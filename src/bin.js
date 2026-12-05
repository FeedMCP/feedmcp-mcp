#!/usr/bin/env node
import { createBridge } from "./bridge.js";
import { helpText, parseConfig, VERSION } from "./config.js";

const cfg = parseConfig();

process.stdout.on("error", (err) => {
  if (err && err.code === "EPIPE") {
    process.exit(0);
  }
  throw err;
});

if (cfg.help) {
  process.stdout.write(`${helpText()}\n`);
  process.exit(0);
}

if (cfg.version) {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}

const bridge = createBridge({
  url: cfg.url,
  apiKey: cfg.apiKey,
  timeoutMs: cfg.timeoutMs,
});

await bridge.start();
