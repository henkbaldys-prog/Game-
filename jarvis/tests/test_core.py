from __future__ import annotations

import pytest

from jarvis_app.agents.registry import build_default_registry
from jarvis_app.brains.providers.mock import MockProvider
from jarvis_app.core.orchestrator.orchestrator import Orchestrator
from jarvis_app.core.planner.planner import TaskPlanner
from jarvis_app.core.runtime.store import RuntimeStore
from jarvis_app.service import JarvisService
from jarvis_app.config import Settings


@pytest.mark.asyncio
async def test_mock_provider_german_greeting():
    provider = MockProvider()
    from jarvis_app.brains.providers.base import ChatMessage

    res = await provider.complete([ChatMessage(role="user", content="Hallo Jarvis")])
    assert "Jarvis" in res.content or "bereit" in res.content.lower()
    assert res.provider == "mock"


@pytest.mark.asyncio
async def test_orchestrator_runs_general_agent():
    llm = MockProvider()
    orch = Orchestrator(build_default_registry(llm))
    result = await orch.handle("Plane eine Kundenrecherche", session_id="t1", history=[])
    assert result.reply
    assert "general" in result.agents_used
    assert result.task_id


@pytest.mark.asyncio
async def test_planner_creates_subtasks():
    plan = TaskPlanner().plan("Recherchiere Kunden")
    assert len(plan.subtasks) >= 1
    assert plan.subtasks[0].agent_id.value == "general"


@pytest.mark.asyncio
async def test_runtime_store_and_chat(tmp_path):
    settings = Settings(
        jarvis_data_dir=tmp_path / "data",
        jarvis_llm_provider="mock",
    )
    service = JarvisService(settings)
    await service.startup()
    out = await service.chat("Hallo Jarvis", session_id="s1")
    assert out["reply"]
    assert out["session_id"] == "s1"
    history = await service.store.get_history("s1")
    assert len(history) >= 2
    tasks = await service.store.list_tasks()
    assert len(tasks) >= 1
