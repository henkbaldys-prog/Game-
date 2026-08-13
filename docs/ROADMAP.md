# Game AI Coach — Development Roadmap

## Phase 1 — Foundation (this PR)

- [x] Expo + TypeScript app shell
- [x] Dark Jarvis HUD UI system
- [x] Hamburger navigation (Coach / Analyzer / Craft)
- [x] Auth screens + Supabase client (demo mode fallback)
- [x] Streaming AI chat orchestrator
- [x] Architecture & database docs

## Phase 2 — Voice & Memory

- [x] Mic button + recording pipeline
- [x] STT via Whisper (mock fallback)
- [x] TTS via expo-speech
- [x] Interruptible speech
- [x] Conversation session context persistence

## Phase 3 — Vision

- [x] Screenshot picker/upload UI
- [x] Vision analysis service
- [x] Analyzer screen recommendations

## Phase 4 — Knowledge & Agents

- [x] Wardogs knowledge package
- [x] Combat / Inventory / Crafting / Exploration / Meta agents
- [x] Fact Checker agent
- [x] Local RAG retrieval over knowledge package
- [x] Craft Optimizer flow

## Phase 5 — Hardening

- [x] Jest test structure + agent/RAG unit tests
- [ ] E2E (Detox / Maestro) — post-MVP
- [ ] Move OpenAI calls to Supabase Edge Functions
- [ ] App Store / Play assets & privacy policy
- [ ] Performance: list virtualization, image compression

## Adding a Future Game

1. Create `src/games/<slug>/` with config + knowledge JSON.
2. Register in `games/registry.ts`.
3. Seed Supabase `games` + `knowledge_entries`.
4. Optionally add game-specific agent tips — core app unchanged.
