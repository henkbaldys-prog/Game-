# JARVIS

Local, modular, multi-agent PC assistant.

## Quick start (Phase 1 Core)

```bash
cd jarvis
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
cp .env.example .env
pytest
uvicorn jarvis_app.main:app --reload --port 8787
```

Open http://127.0.0.1:8787

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)

## Status

**Phase 1 — Core:** chat, orchestrator, provider abstraction, agent registry, logging, UI.
