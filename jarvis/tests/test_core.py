from __future__ import annotations

import pytest

from jarvis_app.agents.registry import build_default_registry
from jarvis_app.brains.providers.mock import MockProvider
from jarvis_app.config import Settings
from jarvis_app.core.orchestrator.orchestrator import Orchestrator
from jarvis_app.core.planner.planner import TaskPlanner
from jarvis_app.security.permissions import ApprovalGate, RiskLevel
from jarvis_app.service import JarvisService
from jarvis_app.tools.builtin import build_tool_manager, list_dir, web_search


@pytest.mark.asyncio
async def test_mock_provider_german_greeting():
    provider = MockProvider()
    from jarvis_app.brains.providers.base import ChatMessage

    res = await provider.complete([ChatMessage(role="user", content="Hallo Jarvis")])
    assert res.provider == "mock"
    assert res.content


@pytest.mark.asyncio
async def test_planner_multi_agent():
    plan = TaskPlanner().plan("Recherchiere Kunden und schreibe Nachrichten")
    agents = {s.agent_id.value for s in plan.subtasks}
    assert "general" in agents
    assert "research" in agents
    assert "writer" in agents
    assert "verifier" in agents


@pytest.mark.asyncio
async def test_orchestrator_parallel_agents():
    llm = MockProvider()
    tools = build_tool_manager()
    orch = Orchestrator(build_default_registry(llm, tools), max_parallel=4)
    result = await orch.handle(
        "Recherchiere potenzielle Kunden und erstelle Nachrichten",
        session_id="t1",
        history=[],
    )
    assert result.reply
    assert "research" in result.agents_used or "general" in result.agents_used
    assert len(result.events) >= 3


@pytest.mark.asyncio
async def test_high_risk_needs_approval():
    ApprovalGate.reset()
    gate = ApprovalGate.get()
    gate.require_high = True
    decision = await gate.ensure(
        action="delete_files",
        risk=RiskLevel.HIGH,
        detail="rm test",
        replay={"tool": "delete_file", "args": {"path": "x.txt"}},
    )
    assert decision.allowed is False
    assert decision.request_id
    pending = gate.list_pending()
    assert pending
    assert pending[0]["has_replay"] is True
    assert gate.approve(pending[0]["id"]) is True
    ok2 = await gate.ensure(
        action="delete_files",
        risk=RiskLevel.HIGH,
        detail="rm test",
        token=pending[0]["id"],
    )
    assert ok2.allowed is True


@pytest.mark.asyncio
async def test_approve_replays_delete(tmp_path):
    settings = Settings(jarvis_data_dir=tmp_path / "data", jarvis_llm_provider="mock")
    service = JarvisService(settings)
    await service.startup()
    target = tmp_path / "killme.txt"
    target.write_text("x", encoding="utf-8")
    # Workspace root is home by default — use absolute path
    blocked = await service.tools.call("delete_file", path=str(target))
    assert blocked["needs_approval"] is True
    rid = blocked["request_id"]
    out = await service.approve(rid)
    assert out["ok"] is True
    assert out["replay_result"]["ok"] is True
    assert not target.exists()


@pytest.mark.asyncio
async def test_tools_list_dir():
    out = await list_dir(".")
    assert out["ok"] is True
    assert "entries" in out


@pytest.mark.asyncio
async def test_service_chat(tmp_path):
    settings = Settings(jarvis_data_dir=tmp_path / "data", jarvis_llm_provider="mock")
    service = JarvisService(settings)
    await service.startup()
    out = await service.chat("Hallo Jarvis", session_id="s1")
    assert out["reply"]
    assert out["session_id"] == "s1"
    assert service.status["cost"].startswith("0")


def test_wake_word_detects_jarvis():
    from jarvis_app.voice.wakeword import WakeWordDetector

    w = WakeWordDetector()
    hit = w.detect("Hey Jarvis öffne den Browser")
    assert hit["detected"] is True
    assert "browser" in hit["command"] or "öffne" in hit["command"]


@pytest.mark.asyncio
async def test_computer_tools_registered():
    tools = build_tool_manager()
    names = {t["name"] for t in tools.list()}
    for required in (
        "open_app",
        "open_url",
        "type_text",
        "press_key",
        "hotkey",
        "click",
        "scroll",
        "screenshot",
        "run_terminal",
    ):
        assert required in names


@pytest.mark.asyncio
async def test_web_search_optional():
    # May succeed or fail depending on network; must not crash
    out = await web_search("jarvis assistant", limit=2)
    assert "ok" in out
    assert "results" in out
