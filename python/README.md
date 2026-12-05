# feedmcp-mcp (`uvx feedmcp-mcp`)

Python stdio-to-Streamable-HTTP MCP bridge for **FeedMCP** (`https://api.feedmcp.com/mcp`) — read-only public social media, creator marketing, ad library, and search trend data across **21 global and Chinese platforms (193 endpoints)**.

> [Website & Docs](https://feedmcp.com/mcp/?utm_source=mcp_stdio_pypi) · [Get an API Key ($0.10 free trial, no card)](https://feedmcp.com/console/keys/?utm_source=mcp_stdio_pypi) · [GitHub](https://github.com/FeedMCP/feedmcp-mcp)

## Quick Start (`uvx`)

```json
{
  "mcpServers": {
    "feedmcp": {
      "command": "uvx",
      "args": ["feedmcp-mcp"],
      "env": {
        "FEEDMCP_API_KEY": "fmk_live_your_api_key"
      }
    }
  }
}
```

- `find` and `describe` work without `FEEDMCP_API_KEY` and are always free.
- `call` is pay-per-call from `$0.0003`; failed calls are free.
- Node.js alternative: `npx -y @feedmcp/mcp`.

mcp-name: com.feedmcp/mcp
