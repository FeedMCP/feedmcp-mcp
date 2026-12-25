# feedmcp-mcp：查小红书、抖音、公众号等 21 个平台数据的 MCP 服务

[简体中文](#简体中文) | [English](#english)

## 简体中文

[FeedMCP](https://feedmcp.com/zh/mcp/?utm_source=mcp_stdio_pypi) 的本地 MCP 服务，用 `uvx` 一行启动，把 21 个平台、194 个公开数据接口接到 Claude Desktop、Cursor、Cherry Studio、Cline 等客户端。不用登录平台账号，也不用准备 Cookie。

| 平台 | 能查什么 |
|---|---|
| [小红书](https://feedmcp.com/zh/apis/xiaohongshu/) | 按关键词搜笔记，笔记详情和点赞、收藏、评论数，评论和回复，博主资料和笔记，蒲公英博主报价和粉丝画像，关键词每日指数 |
| [抖音](https://feedmcp.com/zh/apis/douyin/) | 按关键词搜视频，作品的点赞、评论、收藏、分享数，评论和回复，账号作品，热榜，星图达人报价，巨量算数关键词指数 |
| [微信公众号](https://feedmcp.com/zh/apis/wechat_mp/) | 按关键词搜文章，文章全文，阅读数和互动数，留言，历史文章，账号资料 |
| [视频号](https://feedmcp.com/zh/apis/wechat_channels/) | 按关键词搜视频，账号作品，每条的点赞、收藏、转发、评论数，评论 |
| [微信指数、搜一搜](https://feedmcp.com/zh/apis/wechat/) | 关键词最近 30 天的每日指数，联想词，账号搜索 |
| [微博](https://feedmcp.com/zh/apis/weibo/) | 按关键词实时搜索，评论和回复，热搜榜，用户微博 |
| [B站](https://feedmcp.com/zh/apis/bilibili/) | 按关键词搜视频，播放、点赞、投币、收藏数，评论，UP 主作品，热搜 |
| [知乎](https://feedmcp.com/zh/apis/zhihu/) | 按关键词搜回答和文章，问题下的回答，回答全文，评论，热榜 |
| [快手](https://feedmcp.com/zh/apis/kuaishou/) | 按关键词搜作品，播放、点赞、评论数，评论，账号作品，热榜 |

另有 TikTok（含广告库和 TikTok Shop）、YouTube、Instagram、X、Threads、Telegram、Reddit、LinkedIn、Facebook、Pinterest、Meta 广告库、Google 广告透明中心。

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

- `find`（查接口）和 `describe`（看参数和价格）不用 Key，免费。
- `call` 按次付费，每次 $0.003 起，失败不收费；可以设单次最高价和每把 Key 的总花费上限。
- 注册送 $0.10，不用绑卡：[领取 API Key](https://feedmcp.com/console/keys/?utm_source=mcp_stdio_pypi) · [中文文档](https://feedmcp.com/zh/mcp/?utm_source=mcp_stdio_pypi)
- 客户端支持远程 MCP 的，可以直接填 `https://api.feedmcp.com/mcp`，登录授权就能用。

## English

Python stdio-to-Streamable-HTTP MCP bridge for **FeedMCP** (`https://api.feedmcp.com/mcp`) — read-only public social media, creator marketing, ad library, and search trend data across **21 global and Chinese platforms (194 endpoints)**.

> [Website & Docs](https://feedmcp.com/mcp/?utm_source=mcp_stdio_pypi) · [Get an API Key ($0.10 free trial, no card)](https://feedmcp.com/console/keys/?utm_source=mcp_stdio_pypi) · [GitHub](https://github.com/FeedMCP/feedmcp-mcp)

### Quick Start (`uvx`)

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
- `call` is pay-per-call from `$0.003`; failed calls are free.
- Node.js alternative: `npx -y @feedmcp/mcp`.

mcp-name: com.feedmcp/mcp
