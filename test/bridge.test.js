import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { parseSsePayloads } from "../src/bridge.js";
import { parseConfig, VERSION } from "../src/config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const BIN = resolve(__dirname, "../src/bin.js");

function runCli(args, inputLines = [], env = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [BIN, ...args], {
      env: { ...process.env, ...env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => resolvePromise({ code, stdout, stderr }));
    for (const line of inputLines) {
      child.stdin.write(`${line}\n`);
    }
    child.stdin.end();
  });
}

test("parseConfig reads flags and env vars", () => {
  const cfg = parseConfig(
    ["--url", "https://example.test/mcp", "--api-key=fmk_test_1"],
    { FEEDMCP_API_KEY: "ignored" },
  );
  assert.equal(cfg.url, "https://example.test/mcp");
  assert.equal(cfg.apiKey, "fmk_test_1");
});

test("parseSsePayloads extracts JSON-RPC messages from SSE", () => {
  const sse = [
    "event: message",
    'data: {"jsonrpc":"2.0","id":1,"result":{"ok":true}}',
    "",
    "event: message",
    "data: [DONE]",
    "",
  ].join("\n");
  assert.deepEqual(parseSsePayloads(sse), ['{"jsonrpc":"2.0","id":1,"result":{"ok":true}}']);
});

test("CLI --version and --help exit cleanly", async () => {
  const v = await runCli(["--version"]);
  assert.equal(v.code, 0);
  assert.equal(v.stdout.trim(), VERSION);

  const h = await runCli(["--help"]);
  assert.equal(h.code, 0);
  assert.match(h.stdout, /FEEDMCP_API_KEY/);
});

test("stdio bridge forwards Authorization, tracks session, handles SSE & HTTP errors", async () => {
  const received = [];
  const server = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const msg = JSON.parse(body);
    received.push({ headers: req.headers, msg });

    if (msg.method === "initialize") {
      res.writeHead(200, {
        "content-type": "application/json",
        "mcp-session-id": "sess-42",
      });
      res.end(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { ok: true } }));
      return;
    }
    if (msg.method === "notifications/initialized") {
      res.writeHead(202);
      res.end();
      return;
    }
    if (msg.method === "sse_test") {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { sse: true } })}\n\n`);
      return;
    }
    res.writeHead(502, { "content-type": "text/plain" });
    res.end("Bad Gateway");
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  try {
    const res = await runCli(
      ["--url", `http://127.0.0.1:${port}/mcp`],
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
        JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "sse_test" }),
        JSON.stringify({ jsonrpc: "2.0", id: 3, method: "fail_test" }),
      ],
      { FEEDMCP_API_KEY: "fmk_test_secret" },
    );
    assert.equal(res.code, 0, res.stderr);

    const out = res.stdout
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    assert.equal(out.length, 3, "notifications must not emit stdout responses");
    const byId = Object.fromEntries(out.map((m) => [m.id, m]));
    assert.deepEqual(byId[1].result, { ok: true });
    assert.deepEqual(byId[2].result, { sse: true });
    assert.equal(byId[3].error.code, -32000);
    assert.match(byId[3].error.message, /HTTP 502/);

    // Check auth header forwarded on all requests
    for (const r of received) {
      assert.equal(r.headers.authorization, "Bearer fmk_test_secret");
    }
  } finally {
    server.close();
  }
});

test("live end-to-end stdio bridge against https://api.feedmcp.com/mcp (free find)", async () => {
  const res = await runCli(
    [],
    [
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "feedmcp-mcp-test", version: VERSION },
        },
      }),
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "find", arguments: { query: "xiaohongshu notes" } },
      }),
    ],
    { FEEDMCP_API_KEY: "" },
  );

  assert.equal(res.code, 0, res.stderr);
  const out = res.stdout
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  const byId = Object.fromEntries(out.map((m) => [m.id, m]));

  assert.ok(byId[1]?.result?.serverInfo?.name, "initialize returns serverInfo");
  const toolNames = byId[2]?.result?.tools?.map((t) => t.name) || [];
  for (const expected of ["find", "describe", "call", "account"]) {
    assert.ok(toolNames.includes(expected), `tools/list includes ${expected}`);
  }
  assert.ok(!byId[3]?.result?.isError, "free find succeeds without key");
  const txt = byId[3]?.result?.content?.[0]?.text || "";
  assert.match(txt, /xiaohongshu/);
});

test("exits cleanly on stdout EPIPE without unhandled error stack trace", async () => {
  const child = spawn(process.execPath, [BIN, "--help"], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (d) => {
    stderr += d.toString("utf8");
  });
  child.stdout.destroy();
  const code = await new Promise((r) => child.on("close", r));
  assert.equal(code, 0, stderr);
  assert.equal(stderr, "");
});
