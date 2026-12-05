"""CLI entrypoint for `uvx feedmcp-mcp` / `python -m feedmcp_mcp`."""

from __future__ import annotations

import argparse
import json
import os
import sys
from typing import TextIO

import httpx

from feedmcp_mcp import __version__

DEFAULT_MCP_URL = "https://api.feedmcp.com/mcp"
DEFAULT_TIMEOUT = 60.0


def parse_sse_payloads(text: str) -> list[str]:
    events: list[str] = []
    for block in text.replace("\r\n", "\n").split("\n\n"):
        data_lines = [
            line[5:].lstrip()
            for line in block.split("\n")
            if line.startswith("data:")
        ]
        if data_lines:
            payload = "\n".join(data_lines).strip()
            if payload and payload != "[DONE]":
                events.append(payload)
    return events


class StdioHttpBridge:
    def __init__(
        self,
        *,
        url: str = DEFAULT_MCP_URL,
        api_key: str = "",
        timeout: float = DEFAULT_TIMEOUT,
        stdin: TextIO = sys.stdin,
        stdout: TextIO = sys.stdout,
        stderr: TextIO = sys.stderr,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.url = url
        self.api_key = api_key.strip()
        self.timeout = timeout
        self.stdin = stdin
        self.stdout = stdout
        self.stderr = stderr
        self.transport = transport
        self.session_id: str | None = None

    def _write_line(self, line: str) -> bool:
        try:
            self.stdout.write(f"{line}\n")
            self.stdout.flush()
            return True
        except BrokenPipeError:
            return False

    def _write_rpc_error(self, msg_id: object, code: int, message: str) -> bool:
        if msg_id is None:
            return True
        return self._write_line(
            json.dumps(
                {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": message}},
                ensure_ascii=False,
            )
        )

    def forward_line(self, raw_line: str, client: httpx.Client) -> bool:
        trimmed = raw_line.strip()
        if not trimmed:
            return True
        try:
            parsed = json.loads(trimmed)
        except json.JSONDecodeError as exc:
            self.stderr.write(f"[feedmcp-mcp] invalid JSON on stdin: {exc}\n")
            return True

        is_notification = isinstance(parsed, dict) and "id" not in parsed
        msg_id = parsed.get("id") if isinstance(parsed, dict) else None

        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "User-Agent": f"feedmcp-mcp/{__version__}",
        }
        if self.api_key:
            headers["Authorization"] = (
                self.api_key if self.api_key.startswith("Bearer ") else f"Bearer {self.api_key}"
            )
        if self.session_id:
            headers["Mcp-Session-Id"] = self.session_id

        try:
            resp = client.post(self.url, content=trimmed.encode("utf-8"), headers=headers)
        except Exception as exc:
            if not is_notification:
                return self._write_rpc_error(msg_id, -32000, f"Network error contacting {self.url}: {exc}")
            self.stderr.write(f"[feedmcp-mcp] network error: {exc}\n")
            return True

        returned_session = resp.headers.get("mcp-session-id")
        if returned_session:
            self.session_id = returned_session

        if resp.status_code in (202, 204):
            return True

        body_text = resp.text
        if resp.is_error:
            if body_text.strip().startswith("{"):
                try:
                    maybe_rpc = json.loads(body_text)
                    if isinstance(maybe_rpc, dict) and maybe_rpc.get("jsonrpc") == "2.0":
                        return True if is_notification else self._write_line(json.dumps(maybe_rpc, ensure_ascii=False))
                except Exception:
                    pass
            if not is_notification:
                return self._write_rpc_error(
                    msg_id,
                    -32000,
                    f"Upstream MCP HTTP {resp.status_code}: {body_text[:300] or resp.reason_phrase}",
                )
            return True

        if is_notification or not body_text.strip():
            return True

        content_type = resp.headers.get("content-type", "").lower()
        if "text/event-stream" in content_type:
            for payload in parse_sse_payloads(body_text):
                if not self._write_line(payload):
                    return False
            return True

        try:
            normalized = json.dumps(json.loads(body_text), ensure_ascii=False)
        except Exception:
            normalized = body_text.strip()
        return self._write_line(normalized)

    def run(self) -> int:
        with httpx.Client(timeout=self.timeout, transport=self.transport) as client:
            for line in self.stdin:
                if not self.forward_line(line, client):
                    return 0
        return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="feedmcp-mcp",
        description="FeedMCP stdio-to-Streamable-HTTP MCP bridge (https://api.feedmcp.com/mcp)",
    )
    p.add_argument("-v", "--version", action="store_true", help="Print version and exit")
    p.add_argument("-u", "--url", default=os.environ.get("FEEDMCP_MCP_URL", DEFAULT_MCP_URL), help="Remote MCP URL")
    p.add_argument("-k", "--api-key", default=os.environ.get("FEEDMCP_API_KEY", ""), help="FeedMCP Bearer API key")
    p.add_argument("--timeout", type=float, default=float(os.environ.get("FEEDMCP_TIMEOUT_MS", "60000")) / 1000.0)
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.version:
        print(__version__)
        return 0
    bridge = StdioHttpBridge(url=args.url, api_key=args.api_key, timeout=args.timeout)
    return bridge.run()


if __name__ == "__main__":
    raise SystemExit(main())
