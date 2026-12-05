import { createInterface } from "node:readline";
import { VERSION } from "./config.js";

/**
 * Parse JSON-RPC payloads out of an SSE text/event-stream body.
 * @param {string} text
 * @returns {string[]}
 */
export function parseSsePayloads(text) {
  const events = [];
  const blocks = text.split(/\r?\n\r?\n/);
  for (const block of blocks) {
    const dataLines = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length > 0) {
      const payload = dataLines.join("\n").trim();
      if (payload && payload !== "[DONE]") {
        events.push(payload);
      }
    }
  }
  return events;
}

/**
 * Create a stdio <-> Streamable HTTP MCP bridge.
 */
export function createBridge({
  url,
  apiKey = "",
  timeoutMs = 60_000,
  input = process.stdin,
  output = process.stdout,
  stderr = process.stderr,
  fetchImpl = globalThis.fetch,
}) {
  let sessionId = null;

  function writeLine(str) {
    if (output.destroyed || output.writableEnded) return;
    output.write(`${str}\n`);
  }

  function writeRpcError(id, code, message, data) {
    if (id === undefined || id === null) return;
    const err = { code, message };
    if (data !== undefined) err.data = data;
    writeLine(JSON.stringify({ jsonrpc: "2.0", id, error: err }));
  }

  async function forwardMessage(rawLine) {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      stderr.write(`[@feedmcp/mcp] invalid JSON on stdin: ${err.message}\n`);
      return;
    }

    const isNotification =
      !Array.isArray(parsed) &&
      typeof parsed === "object" &&
      parsed !== null &&
      !("id" in parsed);

    const headers = {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "user-agent": `@feedmcp/mcp/${VERSION}`,
    };
    if (apiKey) {
      headers.authorization = apiKey.startsWith("Bearer ") ? apiKey : `Bearer ${apiKey}`;
    }
    if (sessionId) {
      headers["mcp-session-id"] = sessionId;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchImpl(url, {
        method: "POST",
        headers,
        body: trimmed,
        signal: controller.signal,
      });

      const returnedSession = res.headers?.get?.("mcp-session-id");
      if (returnedSession) {
        sessionId = returnedSession;
      }

      if (res.status === 202 || res.status === 204) {
        return;
      }

      const contentType = (res.headers?.get?.("content-type") || "").toLowerCase();
      const bodyText = await res.text();

      if (!res.ok) {
        if (bodyText.trim().startsWith("{")) {
          try {
            const maybeRpc = JSON.parse(bodyText);
            if (maybeRpc && maybeRpc.jsonrpc === "2.0") {
              if (!isNotification) writeLine(JSON.stringify(maybeRpc));
              return;
            }
          } catch {
            // fall through to generic RPC error
          }
        }
        if (!isNotification && parsed && "id" in parsed) {
          writeRpcError(
            parsed.id,
            -32000,
            `Upstream MCP HTTP ${res.status}: ${bodyText.slice(0, 300) || res.statusText}`,
          );
        }
        return;
      }

      if (isNotification || !bodyText.trim()) {
        return;
      }

      if (contentType.includes("text/event-stream")) {
        for (const payload of parseSsePayloads(bodyText)) {
          writeLine(payload);
        }
      } else {
        // Normalize single-line JSON output for MCP stdio clients
        try {
          writeLine(JSON.stringify(JSON.parse(bodyText)));
        } catch {
          writeLine(bodyText.trim());
        }
      }
    } catch (err) {
      if (!isNotification && parsed && "id" in parsed) {
        writeRpcError(parsed.id, -32000, `Network error contacting ${url}: ${err.message}`);
      } else {
        stderr.write(`[@feedmcp/mcp] network error: ${err.message}\n`);
      }
    } finally {
      clearTimeout(timer);
    }
  }

  function start() {
    const rl = createInterface({ input, crlfDelay: Infinity });
    const pending = new Set();

    rl.on("line", (line) => {
      const p = forwardMessage(line).finally(() => pending.delete(p));
      pending.add(p);
    });

    return new Promise((resolve) => {
      rl.on("close", async () => {
        await Promise.allSettled([...pending]);
        resolve();
      });
    });
  }

  return { start, forwardMessage };
}
