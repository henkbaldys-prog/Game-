# JARVIS — Implementation Plan

## Technology choices

| Layer | Choice | Why |
|-------|--------|-----|
| Language | Python 3.12 | Best agent/tooling ecosystem, async |
| API | FastAPI + WebSocket | Fast, typed, easy UI bridge |
| Data | SQLite (+ FTS5 later) | Zero-ops local persistence |
| UI | Vite + React + TypeScript | Modern chat/tasks dashboard |
| LLM HTTP | `httpx` OpenAI-compatible | Hermes / Premium / Ollama swap |
| Parallelism | `asyncio` + task groups | Multi-agent without heavy infra |
| Tests | `pytest` + `pytest-asyncio` | Required after each phase |
| Package mgmt | `uv` / `pip` + `pyproject.toml` | Simple |

## Dependencies (Phase 1)

```
fastapi, uvicorn[standard], pydantic, pydantic-settings,
httpx, python-dotenv, pyyaml, aiosqlite, pytest, pytest-asyncio
```

UI (Phase 1 minimal): static HTML served by FastAPI first; React UI can follow in same phase if time allows — **Phase 1 delivers a working chat UI** (lightweight SPA).

## Phase checklist

### Phase 0 — Analysis ✅
- [x] Environment audit
- [x] ARCHITECTURE.md
- [x] This plan
- [x] Tech decisions + risks

### Phase 1 — Jarvis Core (now)
- [ ] Project scaffold + settings/.env
- [ ] LLM providers (Mock, OpenAICompatible, Hermes)
- [ ] Agent registry + General agent
- [ ] Planner (simple) + Orchestrator
- [ ] Task runtime + logging
- [ ] Chat API + Web UI
- [ ] Tests green
- [ ] Run server smoke test

### Phase 2 — Multi-agent
Research, Coding, Writer, Browser stubs + parallel tasks + Verifier

### Phase 3 — Tools
Web, filesystem, terminal, Playwright, ComputerControl interface

### Phase 4 — Memory
Short / long / task memory + FTS retrieval

### Phase 5 — Voice
STT/TTS providers + optional wake word

### Phase 6 — Permissions
Full approval UX for HIGH risk

### Phase 7 — Metricool
Optional tool adapter only

### Phase 8 — Autonomy / performance
Goal workflows, resource governor

## Execution rule

After each phase: run code → run tests → fix → update docs → then next phase.
