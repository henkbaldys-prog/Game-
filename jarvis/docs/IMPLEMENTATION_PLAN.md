# JARVIS — Implementation Plan

## Technology choices

| Layer | Choice | Why |
|-------|--------|-----|
| Language | Python 3.12 | Best agent/tooling ecosystem, async |
| API | FastAPI + WebSocket | Fast, typed, easy UI bridge |
| Data | SQLite (+ FTS5) | Zero-ops local persistence |
| UI | Static HTML/JS served by FastAPI | Zero build cost (€0) |
| LLM HTTP | `httpx` OpenAI-compatible | Mock / Ollama / Hermes / optional paid |
| Parallelism | `asyncio` task groups | Multi-agent without heavy infra |
| Tests | `pytest` + `pytest-asyncio` | Required after each phase |
| Package mgmt | `pip` + `pyproject.toml` | Simple |

## Phase checklist

### Phase 0 — Analysis ✅
- [x] Environment audit
- [x] ARCHITECTURE.md
- [x] This plan
- [x] Tech decisions + risks

### Phase 1 — Jarvis Core ✅
- [x] Project scaffold + settings/.env
- [x] LLM providers (Mock, Ollama, OpenAICompatible, Hermes)
- [x] Agent registry + General agent
- [x] Planner + Orchestrator
- [x] Task runtime + logging
- [x] Chat API + Web UI
- [x] Tests green

### Phase 2 — Multi-agent ✅
- [x] Research, Coding, Writer, Browser, Computer, Business, Social, Verifier
- [x] Parallel subtasks + dependency graph

### Phase 3 — Tools ✅
- [x] Web (DuckDuckGo), filesystem, terminal
- [x] ComputerControl: open_app, open_url, type, hotkey, click, scroll, screenshot
- [x] Direct `/api/tools/run` endpoint

### Phase 4 — Memory ✅
- [x] Short/long memory + FTS retrieval

### Phase 5 — Voice ✅
- [x] edge-tts (€0)
- [x] Browser Web Speech mic (€0)
- [x] Wake-word text detector
- [x] Optional Vosk STT hook

### Phase 6 — Permissions ✅
- [x] ApprovalGate + UI Allow/Deny for HIGH risk

### Phase 7 — Metricool
- [ ] Optional adapter only (not required for €0)

### Phase 8 — Autonomy
- [x] Multi-agent goal workflows
- [ ] Resource governor (future)

## Execution rule

After each phase: run code → run tests → fix → update docs → then next phase.
