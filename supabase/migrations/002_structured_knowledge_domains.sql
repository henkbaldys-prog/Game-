-- Expand knowledge categories for structured Wardogs domains
alter table public.knowledge_entries
  drop constraint if exists knowledge_entries_category_check;

alter table public.knowledge_entries
  add constraint knowledge_entries_category_check
  check (category in (
    'item', 'weapon', 'equipment', 'boss', 'recipe',
    'location', 'patch', 'enemy', 'mechanic', 'strategy'
  ));

-- Optional domain column for structured packages
alter table public.knowledge_entries
  add column if not exists domain text
  check (domain is null or domain in (
    'weapons', 'equipment', 'enemies', 'maps', 'strategies', 'crafting'
  ));

create index if not exists knowledge_entries_domain_idx
  on public.knowledge_entries (game_id, domain);
