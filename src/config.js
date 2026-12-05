import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

export const VERSION = pkg.version;
export const DEFAULT_MCP_URL = "https://api.feedmcp.com/mcp";
export const DEFAULT_TIMEOUT_MS = 60_000;

export function parseConfig(argv = process.argv.slice(2), env = process.env) {
  const cfg = {
    url: env.FEEDMCP_MCP_URL || DEFAULT_MCP_URL,
    apiKey: env.FEEDMCP_API_KEY || "",
    timeoutMs: Number(env.FEEDMCP_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      cfg.help = true;
    } else if (arg === "-v" || arg === "--version") {
      cfg.version = true;
    } else if ((arg === "--url" || arg === "-u") && argv[i + 1]) {
      cfg.url = argv[++i];
    } else if (arg.startsWith("--url=")) {
      cfg.url = arg.slice("--url=".length);
    } else if ((arg === "--api-key" || arg === "-k") && argv[i + 1]) {
      cfg.apiKey = argv[++i];
    } else if (arg.startsWith("--api-key=")) {
      cfg.apiKey = arg.slice("--api-key=".length);
    } else if (arg === "--timeout" && argv[i + 1]) {
      cfg.timeoutMs = Number(argv[++i]) || DEFAULT_TIMEOUT_MS;
    }
  }

  return cfg;
}

export function helpText() {
  return [
    `@feedmcp/mcp v${VERSION} — FeedMCP stdio-to-Streamable-HTTP MCP bridge`,
    "",
    "Usage:",
    "  npx -y @feedmcp/mcp [--api-key <key>] [--url <endpoint>]",
    "",
    "Environment variables:",
    "  FEEDMCP_API_KEY    Optional Bearer API key (fmk_live_...). Required for `call` and `account`;",
    "                     `find` and `describe` work without a key.",
    "                     Get $0.10 free trial credit: https://feedmcp.com/console/keys/?utm_source=mcp_stdio",
    `  FEEDMCP_MCP_URL    Override remote MCP endpoint (default: ${DEFAULT_MCP_URL})`,
    `  FEEDMCP_TIMEOUT_MS HTTP timeout in milliseconds (default: ${DEFAULT_TIMEOUT_MS})`,
    "",
    "Options:",
    "  -k, --api-key <key>  Override FEEDMCP_API_KEY",
    "  -u, --url <url>      Override FEEDMCP_MCP_URL",
    "  -v, --version        Print version",
    "  -h, --help           Show this help",
  ].join("\n");
}
