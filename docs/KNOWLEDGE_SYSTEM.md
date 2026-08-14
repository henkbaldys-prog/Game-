# Wardogs Structured Knowledge System

The AI coach answers **only** from verified knowledge packages. If a fact is missing, it must say it does not know.

## Domains (JSON)

Located at `mobile/src/games/wardogs/knowledge/`:

| File | Domain | Maps to DB category |
|------|--------|---------------------|
| `weapons.json` | weapons | `weapon` |
| `equipment.json` | equipment | `equipment` |
| `enemies.json` | enemies | `enemy` |
| `maps.json` | maps | `location` |
| `strategies.json` | strategies | `strategy` |
| `crafting.json` | crafting | `recipe` |

Schemas: `schema.ts`  
Loader: `index.ts` → flattens to `KnowledgeEntry[]`

## Verification rule

Every record has `verification`: `verified` | `unverified` | `deprecated`.

- RAG retrieves **verified only** (`verifiedOnly: true`)
- Unverified rows (e.g. mythic craft rumor) are ignored by the coach
- No match → fixed unknown reply (`UNKNOWN_ANSWER`)
- Fact Checker blocks drafts without verified citations

## Adding knowledge

1. Add/edit JSON in the correct domain file
2. Set `"verification": "verified"` only when sourced
3. Re-seed Supabase via `supabase/seed/wardogs_seed.sql` for remote RAG later
4. App binary unchanged — package reload picks up data

## Database

- `knowledge_entries.category` includes `equipment` and `strategy`
- `knowledge_entries.domain` stores the structured domain name
- See migrations `001_initial_schema.sql` and `002_structured_knowledge_domains.sql`
