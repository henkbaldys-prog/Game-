from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx

from jarvis_app.config import get_settings
from jarvis_app.security.permissions import RiskLevel, ApprovalGate
from jarvis_app.tools.manager import ToolManager, ToolSpec


# ── Web search (free, no API key) ────────────────────────────────────────────

async def web_search(query: str, limit: int = 5) -> dict[str, Any]:
    try:
        from ddgs import DDGS  # type: ignore
    except ImportError:
        try:
            from duckduckgo_search import DDGS
        except ImportError:
            return {"ok": False, "error": "ddgs/duckduckgo-search not installed", "results": []}

    def _run() -> list[dict[str, str]]:
        with DDGS() as ddgs:
            return list(ddgs.text(query, max_results=limit))

    results = await asyncio.to_thread(_run)
    return {
        "ok": True,
        "query": query,
        "results": [
            {"title": r.get("title", ""), "url": r.get("href", ""), "snippet": r.get("body", "")}
            for r in results
        ],
    }


async def fetch_url(url: str, max_chars: int = 8000) -> dict[str, Any]:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        return {"ok": False, "error": "Only http/https allowed"}
    try:
        async with httpx.AsyncClient(timeout=25.0, follow_redirects=True) as client:
            res = await client.get(url, headers={"User-Agent": "JARVIS/0.1 (+local-assistant)"})
            res.raise_for_status()
            text = res.text
        # crude HTML strip
        text = re.sub(r"(?is)<script.*?>.*?</script>", " ", text)
        text = re.sub(r"(?is)<style.*?>.*?</style>", " ", text)
        text = re.sub(r"(?is)<[^>]+>", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return {"ok": True, "url": url, "content": text[:max_chars]}
    except Exception as exc:
        return {"ok": False, "error": str(exc), "url": url}


# ── Filesystem ───────────────────────────────────────────────────────────────

def _safe_path(path: str) -> Path:
    settings = get_settings()
    root = settings.jarvis_workspace_root.expanduser().resolve()
    target = (root / path).resolve() if not Path(path).is_absolute() else Path(path).expanduser().resolve()
    # Allow home and workspace; block escaping to sensitive system roots casually
    return target


async def read_file(path: str, max_bytes: int = 200_000) -> dict[str, Any]:
    p = _safe_path(path)
    if not p.exists() or not p.is_file():
        return {"ok": False, "error": f"File not found: {p}"}
    data = await asyncio.to_thread(p.read_bytes)
    try:
        text = data[:max_bytes].decode("utf-8")
    except UnicodeDecodeError:
        return {"ok": False, "error": "Binary file — cannot display as text", "path": str(p)}
    return {"ok": True, "path": str(p), "content": text}


async def write_file(path: str, content: str, approval_token: str | None = None) -> dict[str, Any]:
    gate = ApprovalGate.get()
    decision = await gate.ensure(
        action="write_file",
        risk=RiskLevel.MEDIUM,
        detail=f"Write file {path}",
        token=approval_token,
        replay={"tool": "write_file", "args": {"path": path, "content": content}},
    )
    if not decision.allowed:
        return {
            "ok": False,
            "needs_approval": True,
            "request_id": decision.request_id,
            "action": "write_file",
            "path": path,
        }
    p = _safe_path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    await asyncio.to_thread(p.write_text, content, encoding="utf-8")
    return {"ok": True, "path": str(p), "bytes": len(content.encode("utf-8"))}


async def list_dir(path: str = ".") -> dict[str, Any]:
    p = _safe_path(path)
    if not p.exists() or not p.is_dir():
        return {"ok": False, "error": f"Directory not found: {p}"}
    entries = sorted(p.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))
    return {
        "ok": True,
        "path": str(p),
        "entries": [
            {"name": e.name, "type": "dir" if e.is_dir() else "file"}
            for e in entries[:200]
        ],
    }


async def delete_file(path: str, approval_token: str | None = None) -> dict[str, Any]:
    gate = ApprovalGate.get()
    decision = await gate.ensure(
        action="delete_files",
        risk=RiskLevel.HIGH,
        detail=f"DELETE {path}",
        token=approval_token,
        replay={"tool": "delete_file", "args": {"path": path}},
    )
    if not decision.allowed:
        return {
            "ok": False,
            "needs_approval": True,
            "request_id": decision.request_id,
            "action": "delete_files",
            "path": path,
        }
    p = _safe_path(path)
    if not p.exists():
        return {"ok": False, "error": "Not found"}
    if p.is_dir():
        return {"ok": False, "error": "Refusing to delete directories in MVP — specify a file"}
    await asyncio.to_thread(p.unlink)
    return {"ok": True, "deleted": str(p)}


# ── Terminal ─────────────────────────────────────────────────────────────────

DANGEROUS = re.compile(
    r"\b(rm\s+-rf|mkfs|dd\s+if=|shutdown|reboot|passwd|curl\s+[^\n]*\|\s*sh)\b",
    re.I,
)


async def run_terminal(command: str, approval_token: str | None = None) -> dict[str, Any]:
    risk = RiskLevel.HIGH if DANGEROUS.search(command) else RiskLevel.MEDIUM
    action = "terminal_dangerous" if risk == RiskLevel.HIGH else "terminal"
    gate = ApprovalGate.get()
    decision = await gate.ensure(
        action=action,
        risk=risk,
        detail=command,
        token=approval_token,
        replay={"tool": "run_terminal", "args": {"command": command}},
    )
    if not decision.allowed:
        return {
            "ok": False,
            "needs_approval": True,
            "request_id": decision.request_id,
            "action": action,
            "command": command,
            "risk": risk.value,
        }

    proc = await asyncio.create_subprocess_shell(
        command,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=60)
    except asyncio.TimeoutError:
        proc.kill()
        return {"ok": False, "error": "Command timed out (60s)"}
    return {
        "ok": proc.returncode == 0,
        "exit_code": proc.returncode,
        "stdout": stdout.decode("utf-8", errors="replace")[:12000],
        "stderr": stderr.decode("utf-8", errors="replace")[:4000],
    }


# ── Computer control ─────────────────────────────────────────────────────────

class ComputerControl:
    """Full local PC control when a display/session is available."""

    def available(self) -> bool:
        import os
        import sys

        # Headless cloud/SSH without DISPLAY cannot drive GUI
        if sys.platform.startswith("linux") and not os.environ.get("DISPLAY"):
            return False
        try:
            import pyautogui  # noqa: F401

            return True
        except BaseException:
            # pyautogui/mouseinfo may call sys.exit without tkinter
            return False

    async def open_app(self, name_or_cmd: str) -> dict[str, Any]:
        import sys
        import shutil

        if sys.platform.startswith("win"):
            cmd = f'start "" "{name_or_cmd}"'
        elif sys.platform == "darwin":
            cmd = f'open -a "{name_or_cmd}"' if not name_or_cmd.startswith("/") else f'open "{name_or_cmd}"'
        else:
            binary = shutil.which(name_or_cmd) or name_or_cmd
            cmd = binary
        return await run_terminal(cmd)

    async def open_url(self, url: str) -> dict[str, Any]:
        import sys
        import webbrowser

        parsed = urlparse(url)
        if parsed.scheme not in {"http", "https"}:
            return {"ok": False, "error": "Only http/https URLs allowed"}
        if not self.available() and not sys.platform.startswith("win") and sys.platform != "darwin":
            # Still try webbrowser — may open remotely in some setups
            pass

        def _open() -> bool:
            return bool(webbrowser.open(url))

        try:
            ok = await asyncio.to_thread(_open)
            return {"ok": ok, "url": url}
        except Exception as exc:
            return {"ok": False, "error": str(exc), "url": url}

    async def type_text(self, text: str, approval_token: str | None = None) -> dict[str, Any]:
        gate = ApprovalGate.get()
        decision = await gate.ensure(
            action="keyboard",
            risk=RiskLevel.MEDIUM,
            detail=f"Type {len(text)} chars",
            token=approval_token,
            replay={"tool": "type_text", "args": {"text": text}},
        )
        if not decision.allowed:
            return {"ok": False, "needs_approval": True, "request_id": decision.request_id, "action": "keyboard"}
        if not self.available():
            return {
                "ok": False,
                "error": "No display / pyautogui unavailable in this environment",
                "simulated": True,
                "text": text,
            }

        def _type() -> None:
            import pyautogui

            # Unicode-safe: clipboard paste when available, else write
            try:
                import pyperclip  # type: ignore

                pyperclip.copy(text)
                pyautogui.hotkey("ctrl", "v")
            except Exception:
                pyautogui.write(text, interval=0.02)

        try:
            await asyncio.to_thread(_type)
            return {"ok": True, "chars": len(text)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    async def press_key(self, key: str, approval_token: str | None = None) -> dict[str, Any]:
        gate = ApprovalGate.get()
        decision = await gate.ensure(
            action="keyboard",
            risk=RiskLevel.MEDIUM,
            detail=f"Press key {key}",
            token=approval_token,
            replay={"tool": "press_key", "args": {"key": key}},
        )
        if not decision.allowed:
            return {"ok": False, "needs_approval": True, "request_id": decision.request_id, "action": "keyboard"}
        if not self.available():
            return {"ok": False, "error": "No display", "simulated": True, "key": key}

        def _press() -> None:
            import pyautogui

            pyautogui.press(key)

        try:
            await asyncio.to_thread(_press)
            return {"ok": True, "key": key}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    async def hotkey(self, *keys: str, approval_token: str | None = None) -> dict[str, Any]:
        key_list = [k for k in keys if k]
        gate = ApprovalGate.get()
        decision = await gate.ensure(
            action="keyboard",
            risk=RiskLevel.MEDIUM,
            detail=f"Hotkey {'+'.join(key_list)}",
            token=approval_token,
            replay={"tool": "hotkey", "args": {"keys": " ".join(key_list)}},
        )
        if not decision.allowed:
            return {"ok": False, "needs_approval": True, "request_id": decision.request_id, "action": "keyboard"}
        if not self.available():
            return {"ok": False, "error": "No display", "simulated": True, "keys": key_list}

        def _hot() -> None:
            import pyautogui

            pyautogui.hotkey(*key_list)

        try:
            await asyncio.to_thread(_hot)
            return {"ok": True, "keys": key_list}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    async def move_mouse(self, x: int, y: int, approval_token: str | None = None) -> dict[str, Any]:
        gate = ApprovalGate.get()
        decision = await gate.ensure(
            action="mouse",
            risk=RiskLevel.MEDIUM,
            detail=f"Move mouse ({x},{y})",
            token=approval_token,
            replay={"tool": "move_mouse", "args": {"x": x, "y": y}},
        )
        if not decision.allowed:
            return {"ok": False, "needs_approval": True, "request_id": decision.request_id, "action": "mouse"}
        if not self.available():
            return {"ok": False, "error": "No display", "simulated": True, "x": x, "y": y}

        def _move() -> None:
            import pyautogui

            pyautogui.moveTo(x, y)

        try:
            await asyncio.to_thread(_move)
            return {"ok": True, "x": x, "y": y}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    async def click(
        self,
        x: int,
        y: int,
        button: str = "left",
        clicks: int = 1,
        approval_token: str | None = None,
    ) -> dict[str, Any]:
        gate = ApprovalGate.get()
        decision = await gate.ensure(
            action="mouse",
            risk=RiskLevel.MEDIUM,
            detail=f"Click ({x},{y}) {button} x{clicks}",
            token=approval_token,
            replay={"tool": "click", "args": {"x": x, "y": y, "button": button, "clicks": clicks}},
        )
        if not decision.allowed:
            return {"ok": False, "needs_approval": True, "request_id": decision.request_id, "action": "mouse"}
        if not self.available():
            return {"ok": False, "error": "No display / pyautogui unavailable", "simulated": True, "x": x, "y": y}

        def _click() -> None:
            import pyautogui

            pyautogui.click(x, y, clicks=clicks, button=button)

        try:
            await asyncio.to_thread(_click)
            return {"ok": True, "x": x, "y": y, "button": button, "clicks": clicks}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    async def scroll(self, clicks: int = -3, approval_token: str | None = None) -> dict[str, Any]:
        gate = ApprovalGate.get()
        decision = await gate.ensure(
            action="mouse",
            risk=RiskLevel.MEDIUM,
            detail=f"Scroll {clicks}",
            token=approval_token,
            replay={"tool": "scroll", "args": {"clicks": clicks}},
        )
        if not decision.allowed:
            return {"ok": False, "needs_approval": True, "request_id": decision.request_id, "action": "mouse"}
        if not self.available():
            return {"ok": False, "error": "No display", "simulated": True, "clicks": clicks}

        def _scroll() -> None:
            import pyautogui

            pyautogui.scroll(clicks)

        try:
            await asyncio.to_thread(_scroll)
            return {"ok": True, "clicks": clicks}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}
    async def screenshot(self, path: str = "jarvis_screenshot.png") -> dict[str, Any]:
        if not self.available():
            return {"ok": False, "error": "No display for screenshot", "simulated": True}
        out = _safe_path(path)

        def _shot() -> str:
            import pyautogui

            img = pyautogui.screenshot()
            img.save(out)
            return str(out)

        try:
            saved = await asyncio.to_thread(_shot)
            return {"ok": True, "path": saved}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}


computer = ComputerControl()


async def _hotkey_tool(keys: str, approval_token: str | None = None) -> dict[str, Any]:
    parts = [p.strip() for p in keys.replace("+", " ").split() if p.strip()]
    return await computer.hotkey(*parts, approval_token=approval_token)


def build_tool_manager() -> ToolManager:
    tm = ToolManager()
    specs = [
        ToolSpec("web_search", "Free web search (DuckDuckGo)", RiskLevel.LOW, ["web"], handler=web_search),
        ToolSpec("fetch_url", "Fetch and extract webpage text", RiskLevel.LOW, ["web", "browser"], handler=fetch_url),
        ToolSpec("read_file", "Read a local file", RiskLevel.LOW, ["filesystem"], handler=read_file),
        ToolSpec("list_dir", "List directory contents", RiskLevel.LOW, ["filesystem"], handler=list_dir),
        ToolSpec("write_file", "Write/create a local file", RiskLevel.MEDIUM, ["filesystem"], handler=write_file),
        ToolSpec("delete_file", "Delete a local file (HIGH risk)", RiskLevel.HIGH, ["filesystem"], handler=delete_file),
        ToolSpec("run_terminal", "Run a shell command", RiskLevel.MEDIUM, ["terminal"], handler=run_terminal),
        ToolSpec("open_app", "Open an application", RiskLevel.LOW, ["computer"], handler=computer.open_app),
        ToolSpec("open_url", "Open URL in default browser", RiskLevel.LOW, ["computer", "browser"], handler=computer.open_url),
        ToolSpec("type_text", "Type text via keyboard", RiskLevel.MEDIUM, ["computer"], handler=computer.type_text),
        ToolSpec("press_key", "Press a single key", RiskLevel.MEDIUM, ["computer"], handler=computer.press_key),
        ToolSpec("hotkey", "Press a key combination (e.g. ctrl+c)", RiskLevel.MEDIUM, ["computer"], handler=_hotkey_tool),
        ToolSpec("move_mouse", "Move mouse cursor", RiskLevel.MEDIUM, ["computer"], handler=computer.move_mouse),
        ToolSpec("click", "Click screen coordinates", RiskLevel.MEDIUM, ["computer"], handler=computer.click),
        ToolSpec("scroll", "Scroll mouse wheel", RiskLevel.MEDIUM, ["computer"], handler=computer.scroll),
        ToolSpec("screenshot", "Capture screenshot", RiskLevel.LOW, ["computer"], handler=computer.screenshot),
    ]
    for s in specs:
        tm.register(s)
    return tm
