# Game AI Coach — Database Design

Supabase (PostgreSQL) schema for auth-linked profiles, multi-game knowledge, and conversation memory.

## ER Overview

```
auth.users 1──1 profiles
profiles 1──* conversations 1──* messages
games 1──* knowledge_entries
games 1──* knowledge_chunks
conversations *──1 games
profiles *──1 games (active_game_id)
```

## Tables

### `profiles`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | = auth.users.id |
| display_name | text | |
| avatar_url | text | nullable |
| language | text | default `en` |
| preferred_voice | text | TTS voice id |
| voice_enabled | boolean | default true |
| subscription_status | text | `free` \| `pro` \| `trial` |
| active_game_id | uuid FK → games | nullable |
| preferences | jsonb | UI/AI prefs |
| created_at / updated_at | timestamptz | |

### `games`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| slug | text unique | e.g. `wardogs` |
| name | text | |
| version | text | game patch version tracked |
| supported_features | text[] | `combat`, `inventory`, `crafting`, … |
| knowledge_sources | jsonb | URLs / package refs |
| is_active | boolean | |
| created_at | timestamptz | |

### `knowledge_entries`

Canonical facts per game (items, weapons, bosses, recipes, locations, patches).

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| game_id | uuid FK | |
| category | text | `item` \| `weapon` \| `boss` \| `recipe` \| `location` \| `patch` |
| slug | text | unique per game |
| title | text | |
| summary | text | |
| content | jsonb | structured payload |
| tags | text[] | |
| verified | boolean | fact-checker trust signal |
| source | text | provenance |
| version | text | patch applicability |
| updated_at | timestamptz | |

Unique: `(game_id, category, slug)`

### `knowledge_chunks`

RAG chunks derived from entries (for embedding search).

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| game_id | uuid FK | |
| entry_id | uuid FK | nullable |
| content | text | chunk text |
| embedding | vector(1536) | pgvector |
| metadata | jsonb | category, tags, title |
| created_at | timestamptz | |

### `conversations`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| user_id | uuid FK → profiles | |
| game_id | uuid FK → games | |
| title | text | |
| session_context | jsonb | loadout, goals, last agents |
| tool_mode | text | `coach` \| `analyzer` \| `craft` |
| created_at / updated_at | timestamptz | |

### `messages`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| conversation_id | uuid FK | |
| role | text | `user` \| `assistant` \| `system` |
| content | text | |
| input_modality | text | `text` \| `voice` \| `screenshot` |
| agents_used | text[] | |
| citations | jsonb | knowledge entry refs |
| media_urls | text[] | screenshot paths |
| metadata | jsonb | |
| created_at | timestamptz | |

### `screenshots`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| user_id | uuid FK | |
| conversation_id | uuid FK | nullable |
| storage_path | text | |
| analysis | jsonb | vision output |
| created_at | timestamptz | |

## RLS (summary)

- Profiles: users read/update own row.
- Conversations / messages / screenshots: owner-only CRUD.
- Games / knowledge: authenticated read; service role write.

## Storage Buckets

- `screenshots` — private, user-prefixed paths
- `avatars` — private

## Indexes

- `knowledge_chunks` IVFFlat / HNSW on `embedding`
- `messages(conversation_id, created_at)`
- `knowledge_entries(game_id, category)`
- GIN on `tags`
