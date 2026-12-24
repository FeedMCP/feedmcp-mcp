# @feedmcp/mcp — FeedMCP 本地 stdio MCP Server

**把小红书、抖音、微信公众号/视频号、微博、B站、知乎、快手以及 TikTok、YouTube、X、Instagram、Reddit 等 21 个平台 194 个公开数据接口，通过标准 stdio MCP 接入 Claude Desktop、Cursor、Cherry Studio、Cline、Windsurf、Gemini CLI 等任意客户端。**

> [English README](./README.en.md) · [Website & Docs](https://feedmcp.com/mcp/?utm_source=mcp_stdio) · [Get API Key ($0.10 free trial)](https://feedmcp.com/console/keys/?utm_source=mcp_stdio) · [194 Endpoints & Pricing](https://feedmcp.com/pricing/?utm_source=mcp_stdio) · [中文文档](https://feedmcp.com/zh/mcp/?utm_source=mcp_stdio)

---

## 为什么用 `@feedmcp/mcp`

- **零依赖轻量桥接**：纯 Node.js（>= 18）实现 stdio ↔ Streamable HTTP (`https://api.feedmcp.com/mcp`) 透传，启动极快，无需本地浏览器、Cookie 或账号登录。
- **免 Key 免费探索**：`find`（按自然语言搜接口）和 `describe`（查参数与单价）无需 API Key 即可免费调用。
- **按次付费、失败不扣费**：调用 `call` 低至 **$0.003/次**，支持 `max_price` 预算上限与 `idempotency_key` 防重扣；接口出错不计费。
- **21 平台统一 JSON**：覆盖小红书（含蒲公英）、抖音（含星图与巨量算数）、微信公众号/视频号/搜一搜、微博、B站、知乎、快手、TikTok、YouTube、Instagram、X、Reddit、LinkedIn、Meta/Google 广告库等。

---

## 快速配置

### Claude Desktop / Cursor / Cherry Studio / Cline / Windsurf

**方式 A：Node.js (`npx`)**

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

**方式 B：Python (`uvx`)**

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

> 仅体验接口搜索（`find` / `describe`）时可省略 `env.FEEDMCP_API_KEY`。获取正式 Key（邮箱注册即送 $0.10 试用金，无需绑卡）：[feedmcp.com/console/keys](https://feedmcp.com/console/keys/?utm_source=mcp_stdio)

### Gemini CLI

本仓库就是一个 Gemini CLI 扩展，一条命令安装：

```bash
gemini extensions install https://github.com/FeedMCP/feedmcp-mcp
```

安装时会提示填写 API Key，存进系统钥匙串；留空也能装，只能查接口和价格。以后要改 Key，运行 `gemini extensions config feedmcp`。也可以不填，改用环境变量 `FEEDMCP_API_KEY`。

### 如果客户端原生支持远程 Streamable HTTP MCP

无需启动本地进程，直接配置远程地址即可：

```json
{
  "mcpServers": {
    "feedmcp": {
      "url": "https://api.feedmcp.com/mcp",
      "headers": {
        "Authorization": "Bearer fmk_live_your_api_key"
      }
    }
  }
}
```

---

## 暴露的 4 个 MCP 工具

| 工具 | 鉴权 | 计费 | 说明 |
| --- | --- | --- | --- |
| `find` | 免 Key | 免费 | 用中文或英文搜索匹配的平台接口与单价 |
| `describe` | 免 Key | 免费 | 查看指定接口的完整参数、返回字段与价格 |
| `call` | API Key | 按次计费（失败免费） | 执行一次接口调用，支持 `max_price` 与 `idempotency_key` |
| `account` | API Key | 免费 | 查询当前账户余额与近期消费 |

---

## 环境变量与命令行参数

| 变量 / 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `FEEDMCP_API_KEY` / `--api-key` | 无 | FeedMCP Bearer API Key |
| `FEEDMCP_MCP_URL` / `--url` | `https://api.feedmcp.com/mcp` | 远程 MCP 服务端点 |
| `FEEDMCP_TIMEOUT_MS` / `--timeout` | `60000` | 单次 HTTP 请求超时（毫秒） |

---

## 开发与测试

```bash
npm test
```

测试包含本地 Mock HTTP Server 单元测试（鉴权头透传、Session 追踪、SSE 解析、错误包装）以及针对 `https://api.feedmcp.com/mcp` 的真实免 Key 联调测试。

---

## 相关链接

- 主仓库与全量中英文档：[FeedMCP/feedmcp](https://github.com/FeedMCP/feedmcp)
- 官网中文文档：[feedmcp.com/zh](https://feedmcp.com/zh/?utm_source=mcp_stdio)
- MCP 接入指南：[feedmcp.com/zh/mcp](https://feedmcp.com/zh/mcp/?utm_source=mcp_stdio)
- License: MIT
