-- Game AI Coach initial schema
-- Requires: pgcrypto, vector (pgvector)

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- Games
create table public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  version text not null default '1.0.0',
  supported_features text[] not null default '{}',
  knowledge_sources jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  language text not null default 'en',
  preferred_voice text,
  voice_enabled boolean not null default true,
  subscription_status text not null default 'free'
    check (subscription_status in ('free', 'pro', 'trial')),
  active_game_id uuid references public.games (id) on delete set null,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Knowledge entries (canonical facts)
create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  category text not null
    check (category in ('item', 'weapon', 'equipment', 'boss', 'recipe', 'location', 'patch', 'enemy', 'mechanic', 'strategy')),
  slug text not null,
  title text not null,
  summary text not null default '',
  content jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}',
  verified boolean not null default true,
  source text,
  version text,
  updated_at timestamptz not null default now(),
  unique (game_id, category, slug)
);

create index knowledge_entries_game_category_idx
  on public.knowledge_entries (game_id, category);
create index knowledge_entries_tags_idx
  on public.knowledge_entries using gin (tags);

-- RAG chunks
create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  entry_id uuid references public.knowledge_entries (id) on delete cascade,
  content text not null,
  embedding vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index knowledge_chunks_game_idx on public.knowledge_chunks (game_id);

-- Conversations
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  game_id uuid not null references public.games (id) on delete restrict,
  title text not null default 'New session',
  session_context jsonb not null default '{}'::jsonb,
  tool_mode text not null default 'coach'
    check (tool_mode in ('coach', 'analyzer', 'craft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_user_idx on public.conversations (user_id, updated_at desc);

-- Messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  input_modality text not null default 'text'
    check (input_modality in ('text', 'voice', 'screenshot')),
  agents_used text[] not null default '{}',
  citations jsonb not null default '[]'::jsonb,
  media_urls text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx
  on public.messages (conversation_id, created_at);

-- Screenshots metadata
create table public.screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  storage_path text not null,
  analysis jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Auto profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

-- RLS
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.knowledge_entries enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.screenshots enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "games_read_authenticated" on public.games
  for select to authenticated using (is_active = true);

create policy "knowledge_entries_read" on public.knowledge_entries
  for select to authenticated using (true);
create policy "knowledge_chunks_read" on public.knowledge_chunks
  for select to authenticated using (true);

create policy "conversations_owner_all" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "messages_owner_all" on public.messages
  for all using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

create policy "screenshots_owner_all" on public.screenshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage buckets (run in dashboard or via storage API)
-- insert into storage.buckets (id, name, public) values ('screenshots', 'screenshots', false);
-- insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false);
