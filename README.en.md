# @feedmcp/mcp — FeedMCP Stdio MCP Server

Stdio-to-Streamable-HTTP MCP bridge for **FeedMCP** (`https://api.feedmcp.com/mcp`). Connect Claude Desktop, Cursor, Cherry Studio, Cline, Windsurf, Gemini CLI, and any local stdio MCP client to **194 read-only public data endpoints across 21 global and Chinese social platforms** — zero local scraping, zero cookies, pay per call from `$0.003` (failed calls are free).

> [中文文档](./README.md) · [Website](https://feedmcp.com/?utm_source=mcp_stdio) · [Get an API Key ($0.10 free trial)](https://feedmcp.com/console/keys/?utm_source=mcp_stdio) · [Endpoint Pricing](https://feedmcp.com/pricing/?utm_source=mcp_stdio)

## Quick Start

```json
{
  "mcpServers": {
    "feedmcp": {
      "command": "npx",
      "args": ["-y", "@feedmcp/mcp"],
      "env": {
        "FEEDMCP_API_KEY": "fmk_live_your_api_key"
      }
    }
  }
}
```

`find` and `describe` work without `FEEDMCP_API_KEY`. Sign up with email for `$0.10` free trial credit (no card required) at [feedmcp.com/console/keys](https://feedmcp.com/console/keys/?utm_source=mcp_stdio).

### Gemini CLI

This repository is a Gemini CLI extension:

```bash
gemini extensions install https://github.com/FeedMCP/feedmcp-mcp
```

The installer asks for your API key and keeps it in the system keychain. Leave it empty to only search endpoints and prices, or set the `FEEDMCP_API_KEY` environment variable instead. Change the key later with `gemini extensions config feedmcp`.

## Platforms Covered (21)

- **Chinese**: Xiaohongshu (RedNote + PGY), Douyin (+ Xingtu & Ocean Engine Index), WeChat Official Accounts, WeChat Channels, WeChat Search & Index, Weibo, Bilibili, Zhihu, Kuaishou.
- **Global**: TikTok, YouTube, Instagram, X (Twitter), Reddit, LinkedIn, Threads, Facebook, Pinterest, Telegram, Meta Ad Library, Google Ads Transparency.

## Tools

- `find` — free, no key: discover endpoints and prices by natural language query.
- `describe` — free, no key: inspect parameters and response schema for an endpoint.
- `call` — pay per call from `$0.003` (failed calls free): fetch one page of normalized JSON with optional `max_price` and `idempotency_key`.
- `account` — free (key required): check balance and usage.

## Test

```bash
npm test
```

## License

MIT
