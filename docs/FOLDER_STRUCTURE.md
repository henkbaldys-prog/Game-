# Game AI Coach — Folder Structure

```
/
├── docs/                          # Architecture, DB, roadmap
├── supabase/
│   ├── migrations/                # SQL schema
│   └── seed/                      # Wardogs seed data
├── mobile/                        # Expo React Native app
│   ├── app/                       # Expo Router (file-based nav)
│   │   ├── _layout.tsx
│   │   ├── index.tsx              # Auth gate / redirect
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   └── signup.tsx
│   │   └── (app)/
│   │       ├── _layout.tsx        # Drawer (hamburger)
│   │       ├── coach.tsx          # Primary AI companion
│   │       ├── analyzer.tsx       # Screenshot analyzer
│   │       └── craft.tsx          # Craft optimizer
│   ├── src/
│   │   ├── agents/                # Multi-agent system
│   │   ├── games/                 # Game plugins (Wardogs first)
│   │   ├── services/              # AI, auth, RAG, voice, vision
│   │   ├── features/              # Feature composition
│   │   ├── components/            # Reusable UI
│   │   ├── hooks/
│   │   ├── theme/
│   │   ├── store/
│   │   ├── config/
│   │   ├── types/
│   │   └── utils/
│   ├── __tests__/
│   ├── assets/
│   └── package.json
└── README.md
```

## Expansion Path

| Change | Touch |
|--------|-------|
| New game | `src/games/<slug>/` + registry + optional seed |
| New agent | `src/agents/<name>/` + orchestrator registration |
| New tool screen | `app/(app)/` + drawer item |
| New knowledge | game package + `knowledge_entries` seed |
