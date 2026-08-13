# Game AI Coach — Architecture Plan

## Vision

A Jarvis-like mobile AI teammate for gamers. Users see **one** coach; behind the scenes a multi-agent system routes intent, retrieves verified game knowledge (RAG), and streams answers with voice-first UX.

## Principles

1. **Game-agnostic core** — no Wardogs logic in UI or orchestrator; games are plugins.
2. **One face, many agents** — specialized agents + fact-checker; user never picks agents.
3. **Verified-first answers** — RAG + fact checker; admit unknowns instead of inventing.
4. **Voice-first companion** — STT/TTS, interruptible speech, session memory.
5. **Clean architecture** — UI → features/hooks → services → agents/games → data.

## High-Level Diagram

```
┌─────────────────────────────────────────────────────────┐
│  Expo App (React Native + TypeScript)                   │
│  Coach | Screenshot Analyzer | Craft Optimizer          │
└───────────────────────┬─────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────┐
│  Orchestrator                                           │
│  Intent → Agent routing → Fact check → Stream response  │
└───┬─────────┬─────────┬─────────┬─────────┬─────────────┘
    │         │         │         │         │
 Combat  Inventory  Crafting  Exploration  Meta
    └─────────┴─────────┴─────────┴─────────┘
                        │
              Fact Checker Agent
                        │
┌───────────────────────▼─────────────────────────────────┐
│  RAG Layer                                              │
│  Embeddings → Knowledge retrieval → Citation context    │
└───────────────────────┬─────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────┐
│  Supabase                                               │
│  Auth | Profiles | Conversations | Knowledge | Storage  │
└─────────────────────────────────────────────────────────┘
```

## Layers

| Layer | Responsibility |
|-------|----------------|
| `app/` | Expo Router screens & navigation shells |
| `features/` | Screen-level composition & view-models |
| `components/` | Reusable UI (avatar, mic, messages, drawer) |
| `hooks/` | Voice, chat, auth, session state |
| `services/` | OpenAI, Supabase, voice, vision, RAG |
| `agents/` | Domain agents + orchestrator + fact checker |
| `games/` | Game registry + per-game knowledge packages |
| `theme/` | Design tokens (Jarvis HUD aesthetic) |

## Multi-Agent Flow

1. User message (text or voice transcript) + optional screenshot + session context.
2. Orchestrator classifies intent (`combat | inventory | crafting | exploration | meta | general`).
3. Relevant agent(s) receive query + RAG snippets for the active game.
4. Fact Checker validates claims against knowledge hits; strips or marks unverified content.
5. Response streams to UI; TTS speaks when voice mode is on; message persisted.

## Game Plugin Contract

Adding a game requires only:

- `games/<slug>/config.ts` — id, name, features, version
- `games/<slug>/knowledge/*` — items, bosses, recipes, locations, patches
- Optional agent overrides registered in the game package
- Registry entry in `games/registry.ts`

The app binary does not change.

## AI Stack

- **Chat**: OpenAI chat completions (streaming)
- **Vision**: GPT-4o / vision model for screenshots
- **STT**: Audio recording → Whisper (with text fallback)
- **TTS**: `expo-speech` (device voices; swappable later)
- **RAG**: Local knowledge index for MVP + Supabase `knowledge_chunks` + embeddings for production

## Offline / Demo Mode

When `EXPO_PUBLIC_OPENAI_API_KEY` or Supabase env vars are missing, services use deterministic mock responders so UI, agents, and flows remain demoable without secrets.

## Security

- Keys via Expo public env (client) for MVP; move chat/vision to Edge Functions before store launch.
- RLS on all user-owned tables.
- Screenshot storage in private buckets with signed URLs.
