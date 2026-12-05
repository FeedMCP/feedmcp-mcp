import io
import json
import unittest

import httpx

from feedmcp_mcp import __version__
from feedmcp_mcp.__main__ import StdioHttpBridge, main, parse_sse_payloads


class TestFeedMcpPythonBridge(unittest.TestCase):
    def test_parse_sse_payloads(self) -> None:
        sse = 'event: message\ndata: {"jsonrpc":"2.0","id":1,"result":{"ok":true}}\n\ndata: [DONE]\n\n'
        self.assertEqual(parse_sse_payloads(sse), ['{"jsonrpc":"2.0","id":1,"result":{"ok":true}}'])

    def test_version_flag(self) -> None:
        self.assertEqual(main(["--version"]), 0)

    def test_mock_bridge_auth_session_sse_and_errors(self) -> None:
        seen = []

        def handler(request: httpx.Request) -> httpx.Response:
            msg = json.loads(request.content.decode("utf-8"))
            seen.append((dict(request.headers), msg))
            if msg.get("method") == "initialize":
                return httpx.Response(
                    200,
                    headers={"mcp-session-id": "sess-py-1"},
                    json={"jsonrpc": "2.0", "id": msg["id"], "result": {"ok": True}},
                )
            if msg.get("method") == "notifications/initialized":
                return httpx.Response(202)
            if msg.get("method") == "sse_call":
                return httpx.Response(
                    200,
                    headers={"content-type": "text/event-stream"},
                    text='event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"sse":true}}\n\n',
                )
            return httpx.Response(502, text="Bad Gateway")

        stdin = io.StringIO(
            "\n".join(
                [
                    json.dumps({"jsonrpc": "2.0", "id": 1, "method": "initialize"}),
                    json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}),
                    json.dumps({"jsonrpc": "2.0", "id": 2, "method": "sse_call"}),
                    json.dumps({"jsonrpc": "2.0", "id": 3, "method": "boom"}),
                ]
            )
            + "\n"
        )
        stdout = io.StringIO()
        stderr = io.StringIO()

        bridge = StdioHttpBridge(
            url="https://mock.feedmcp.test/mcp",
            api_key="fmk_test_py",
            stdin=stdin,
            stdout=stdout,
            stderr=stderr,
            transport=httpx.MockTransport(handler),
        )
        self.assertEqual(bridge.run(), 0)
        lines = [json.loads(l) for l in stdout.getvalue().strip().splitlines()]
        self.assertEqual(len(lines), 3)
        self.assertEqual(lines[0]["result"], {"ok": True})
        self.assertEqual(lines[1]["result"], {"sse": True})
        self.assertEqual(lines[2]["error"]["code"], -32000)
        self.assertEqual(seen[0][0]["authorization"], "Bearer fmk_test_py")
        self.assertEqual(seen[1][0]["mcp-session-id"], "sess-py-1")

    def test_live_free_find(self) -> None:
        stdin = io.StringIO(
            "\n".join(
                [
                    json.dumps(
                        {
                            "jsonrpc": "2.0",
                            "id": 1,
                            "method": "initialize",
                            "params": {
                                "protocolVersion": "2025-06-18",
                                "capabilities": {},
                                "clientInfo": {"name": "feedmcp-mcp-py-test", "version": __version__},
                            },
                        }
                    ),
                    json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}}),
                    json.dumps(
                        {
                            "jsonrpc": "2.0",
                            "id": 3,
                            "method": "tools/call",
                            "params": {"name": "find", "arguments": {"query": "xiaohongshu"}},
                        }
                    ),
                ]
            )
            + "\n"
        )
        stdout = io.StringIO()
        bridge = StdioHttpBridge(stdin=stdin, stdout=stdout, stderr=io.StringIO())
        self.assertEqual(bridge.run(), 0)
        msgs = [json.loads(l) for l in stdout.getvalue().strip().splitlines()]
        self.assertEqual(len(msgs), 3)
        self.assertEqual(msgs[0]["result"]["serverInfo"]["name"], "feedmcp")
        tool_names = [t["name"] for t in msgs[1]["result"]["tools"]]
        self.assertIn("find", tool_names)
        self.assertIn("xiaohongshu", msgs[2]["result"]["content"][0]["text"])


if __name__ == "__main__":
    unittest.main()
