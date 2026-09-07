# JARVIS — Architecture

Personal, voice-capable, multi-agent PC assistant. Local-first, modular, expandable.

## Environment snapshot (Phase 0)

| Item | Current Cloud Agent VM | Target (your PC) |
|------|------------------------|------------------|
| OS | Ubuntu 24.04, Linux x86_64 | Windows / macOS / Linux |
| CPU / RAM | 4 cores / 15 GB | Use local hardware |
| GPU | None in this VM | Optional (Ollama / local STT) |
| Python | 3.12.3 | ≥ 3.11 |
| Node | 22.x | for UI build |
| Existing repo | Game AI Coach (`mobile/`) | Jarvis lives in `jarvis/` beside it |

**Important:** This Cursor Cloud VM is *not* your personal desktop. Computer Control / Wake Word / local mic will run as **interfaces + safe stubs** here, and as real drivers on your PC.

## Design principles

1. **MVP first** — working chat + orchestrator before voice/desktop automation
2. **Provider abstraction** — swap Hermes / Premium / Ollama without rewriting agents
3. **Permission gates** — high-risk actions require explicit approval
4. **Parallel by default** — independent subtasks run concurrently (`asyncio`)
5. **Observable** — every agent/tool call is logged and visible in UI

## High-level architecture

```
User (Voice / Chat UI)
        │
        ▼
┌───────────────────┐
│  API / Gateway    │  FastAPI + WebSocket
└─────────┬─────────┘
          ▼
┌───────────────────┐
│  Jarvis Core      │
│  Planner → Router │
│  Orchestrator     │
│  Runtime / Tasks  │
└───┬─────┬─────┬───┘
    │     │     │
 Brains  Agents  Tools
    │     │     │
 Memory  Security  Voice
```

## Components

| Module | Responsibility |
|--------|----------------|
| `brains/providers` | LLMProvider interface: Mock, OpenAI-compatible, Hermes |
| `core/planner` | Goal → task graph (subtasks, deps, parallel groups) |
| `core/router` | Intent → agent selection |
| `core/orchestrator` | Schedule, parallelize, retry, merge, verify |
| `core/runtime` | Task store, crash recovery hooks |
| `agents/*` | Specialized workers (research, coding, …) |
| `tools/*` | Capability plugins with risk metadata |
| `memory/*` | Short-term session + long-term searchable store |
| `security/*` | Risk levels + approval gate |
| `voice/*` | STT / TTS / Wake Word providers |
| `ui/` | Web dashboard (Chat, Tasks, Agents, Settings) |

## LLM providers (no hardcoding)

```
LLMProvider
├── MockProvider          # offline / demo (always available)
├── OpenAICompatible      # OpenAI, Groq, OpenRouter, Ollama, local vLLM
└── HermesProvider        # Nous Hermes Agent OpenAI-compatible API server
```

Config via `.env` + `settings.yaml`. Switch models in Settings without code changes.

**Hermes integration (current):** treat Hermes as an OpenAI-compatible upstream (`HERMES_BASE_URL` + key). Optional later: TUI gateway / ACP for deeper tool events.

## Agents (Phase 1 stubs → full later)

| Agent | Phase |
|-------|-------|
| General / Concierge | 1 |
| Research | 2 |
| Coding | 2 |
| Writer | 2 |
| Browser | 2–3 |
| Computer | 3 |
| Business | 2 |
| Social | 7 (+ Metricool tool) |
| Verifier | 2 |

## Tools

Registered in Tool Manager with: name, description, permissions, I/O schema, risk level.

Agents only receive tools on their allowlist.

## Computer Control

Behind `ComputerControlProvider`:

- **Stub** (CI / headless / cloud)
- **Desktop** (later: pyautogui / platform native / optional Open-Interpreter-style loop)

Never raw OS writes without permission checks.

## Voice

```
VoiceProvider
├── STT: Mock → faster-whisper (local) → optional cloud
├── TTS: Mock → edge-tts / piper (local) → optional cloud
└── WakeWord: optional openWakeWord / Porcupine-compatible interface
```

## Memory

- **Short-term:** current conversation + active task context (SQLite / in-memory)
- **Long-term:** curated facts, preferences, project notes (SQLite FTS5)
- **Task memory:** durable task graph + status for crash resume

## Security model

| Risk | Policy |
|------|--------|
| LOW | Auto (read, search, open apps, calc) |
| MEDIUM | Log + optional confirm |
| HIGH | Explicit user approval before execute |

High-risk examples: delete files, send messages, purchases, credential changes, system config.

## Local vs API

| Component | Local | Optional API |
|-----------|-------|--------------|
| Orchestrator / agents | Yes | — |
| Mock brain | Yes | — |
| Premium / Hermes brain | — | Yes |
| Ollama brain | Yes (on your PC) | — |
| Filesystem / terminal | Yes | — |
| Browser (Playwright) | Yes | — |
| Computer control | Yes (your PC) | — |
| STT/TTS | Prefer local | Cloud fallback |
| Metricool | — | Optional tool |
| Web search | Local scrape / DuckDuckGo | Serper/Tavily optional |

## Risks

1. **Computer control misuse** → permission system + defaults deny HIGH
2. **API key leakage** → `.env` only, never commit secrets
3. **No GPU in cloud VM** → cannot fully demo local LLM/STT here
4. **Hermes as external process** → version drift; keep OpenAI-compatible adapter thin
5. **Autonomous spam/scraping** → rate limits + approval for outbound messages
6. **Crash mid-task** → task persistence from Phase 1 runtime table

## Non-goals (MVP)

- Full Metricool
- Perfect wake word
- Unrestricted auto-purchases / auto-email-send
- Replacing OS security
