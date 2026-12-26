-- TrueDeal P9.6A Initial PostgreSQL Schema
-- Reuses P9.5 Personal Context, User Records (History/Studio/Twin/LifeMap/Radar),
-- Record Links, and Assumption Revisions.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  email text not null default '',
  preferred_currency char(3) not null default 'USD',
  region text not null default 'en-US',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.personal_context (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  schema_version integer not null default 1,
  preferred_currency char(3) not null default 'USD',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_id text not null,
  record_kind text not null check (
    record_kind in ('history', 'studio', 'twin', 'lifemap', 'radar')
  ),
  title text not null,
  schema_version integer not null default 1,
  payload jsonb not null,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, record_kind, local_id)
);

create index if not exists idx_user_records_user_kind
  on public.user_records (user_id, record_kind, updated_at desc);

create table if not exists public.record_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_kind text not null check (
    source_kind in ('studio', 'twin', 'lifemap', 'radar', 'recurring')
  ),
  source_local_id text not null,
  target_kind text not null check (
    target_kind in ('studio', 'twin', 'lifemap', 'radar', 'recurring')
  ),
  target_local_id text not null,
  relationship text not null,
  created_at timestamptz not null default now(),
  unique (
    user_id,
    source_kind,
    source_local_id,
    target_kind,
    target_local_id,
    relationship
  )
);

create index if not exists idx_record_links_user_source
  on public.record_links (user_id, source_kind, source_local_id);

create index if not exists idx_record_links_user_target
  on public.record_links (user_id, target_kind, target_local_id);

create table if not exists public.assumption_revisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_kind text not null check (
    record_kind in ('studio', 'twin', 'lifemap', 'radar', 'context')
  ),
  record_local_id text not null,
  revision integer not null check (revision >= 1),
  assumption_key text not null,
  previous_value jsonb,
  new_value jsonb not null,
  reason text not null default '',
  source_type text not null check (
    source_type in ('user_entered', 'verified_observation', 'imported', 'calculated')
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_assumption_revisions_user_record
  on public.assumption_revisions (user_id, record_kind, record_local_id, revision desc);

-- Automatically provision a profile row on user signup (locked down to trigger execution only)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      pg_catalog.split_part(coalesce(new.email, ''), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
