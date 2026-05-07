-- 0001_init.sql
-- Initial schema for the Argus web build.
--
-- Tables:
--   public.user_settings   — per-user app settings + AES-256-GCM encrypted Together API key
--   public.chat_sessions   — per-user chat conversation containers
--   public.chat_messages   — individual messages within a session
--   public.watchlists      — per-user ticker watchlists
--   public.rate_limits     — sliding-window rate limit counters (service-role only)
--
-- All tables in `public` are exposed via the Supabase Data API. Every table has
-- RLS enabled and policies that scope rows to `auth.uid() = user_id`. Tables
-- that should NEVER be touched by the browser (rate_limits) have RLS on with
-- no policies — locking out anon/authenticated entirely; only service_role bypasses.

-- ─────────────────────────────────────────────────────────────────────
-- user_settings — 1:1 with auth.users
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  selected_model_id text,
  system_prompt_override text,
  together_api_key_encrypted text,  -- AES-256-GCM ciphertext, base64-encoded
  together_api_key_iv text,          -- 12-byte IV, base64-encoded
  together_api_key_tag text,         -- 16-byte GCM auth tag, base64-encoded
  has_api_key boolean generated always as (together_api_key_encrypted is not null) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

drop policy if exists user_settings_self_select on public.user_settings;
create policy user_settings_self_select on public.user_settings
  for select using (auth.uid() = user_id);

drop policy if exists user_settings_self_insert on public.user_settings;
create policy user_settings_self_insert on public.user_settings
  for insert with check (auth.uid() = user_id);

drop policy if exists user_settings_self_update on public.user_settings;
create policy user_settings_self_update on public.user_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists user_settings_self_delete on public.user_settings;
create policy user_settings_self_delete on public.user_settings
  for delete using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────
-- chat_sessions
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chat_sessions_user_updated_idx
  on public.chat_sessions(user_id, updated_at desc);

alter table public.chat_sessions enable row level security;

drop policy if exists chat_sessions_self on public.chat_sessions;
create policy chat_sessions_self on public.chat_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────
-- chat_messages
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','tool','system')),
  content jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_session_created_idx
  on public.chat_messages(session_id, created_at);

alter table public.chat_messages enable row level security;

drop policy if exists chat_messages_self on public.chat_messages;
create policy chat_messages_self on public.chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────
-- watchlists
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Default',
  tickers text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists watchlists_user_idx on public.watchlists(user_id);

alter table public.watchlists enable row level security;

drop policy if exists watchlists_self on public.watchlists;
create policy watchlists_self on public.watchlists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────
-- rate_limits — service-role only (RLS on, no policies = locked from anon/auth)
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (user_id, bucket, window_start)
);

create index if not exists rate_limits_window_idx
  on public.rate_limits(bucket, window_start);

alter table public.rate_limits enable row level security;
-- intentionally no policies — only service_role bypasses RLS

-- ─────────────────────────────────────────────────────────────────────
-- updated_at triggers (cheap; fires on any UPDATE)
-- ─────────────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_settings_updated_at on public.user_settings;
create trigger user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

drop trigger if exists chat_sessions_updated_at on public.chat_sessions;
create trigger chat_sessions_updated_at
  before update on public.chat_sessions
  for each row execute function public.set_updated_at();

drop trigger if exists watchlists_updated_at on public.watchlists;
create trigger watchlists_updated_at
  before update on public.watchlists
  for each row execute function public.set_updated_at();
