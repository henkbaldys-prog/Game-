# Game- / JARVIS Workspace

This repository contains:

1. **`jarvis/`** — Local multi-agent PC assistant (JARVIS Core, Phase 1)
2. **`mobile/`** — Game AI Coach (Expo mobile companion for gamers / Wardogs)

## JARVIS (PC Assistant)

```bash
cd jarvis
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
pytest
uvicorn jarvis_app.main:app --reload --port 8787
```

Docs: `jarvis/docs/ARCHITECTURE.md`, `jarvis/docs/IMPLEMENTATION_PLAN.md`

---

# Game AI Coach

Jarvis-like mobile AI teammate for gamers. First supported game: **Wardogs**. Architecture supports unlimited future games via knowledge packages — no app rebuild required.

## Quick start

```bash
cd mobile
cp .env.example .env
npm install
npm start
```

Continue as **guest** to explore demo mode (no API keys required). Agents, RAG, voice UI, screenshot analyzer, and craft optimizer all run with verified local Wardogs knowledge.

### Optional live AI

Set in `mobile/.env`:

- `EXPO_PUBLIC_OPENAI_API_KEY` — chat polish, Whisper STT, vision
- `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` — auth + persistence
- `EXPO_PUBLIC_DEMO_MODE=false`

Apply database schema:

```bash
# In your Supabase SQL editor
supabase/migrations/001_initial_schema.sql
supabase/seed/wardogs_seed.sql
```

## App surfaces

| Screen | Purpose |
|--------|---------|
| AI Coach | Voice-first companion chat |
| Screenshot Analyzer | Vision loadout / scene analysis |
| Craft Optimizer | Resource-efficient craft decisions |

## Architecture

See:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATABASE.md](docs/DATABASE.md)
- [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md)
- [docs/ROADMAP.md](docs/ROADMAP.md)
- [docs/KNOWLEDGE_SYSTEM.md](docs/KNOWLEDGE_SYSTEM.md) — Wardogs verified knowledge domains

### Adding a game

1. Create `mobile/src/games/<slug>/` with config + knowledge.
2. Register in `games/registry.ts`.
3. Seed Supabase `games` + `knowledge_entries`.

## Tests

```bash
cd mobile && npm test
```

## Stack

Expo · React Native · TypeScript · Supabase · OpenAI (chat, vision, Whisper) · multi-agent RAG
