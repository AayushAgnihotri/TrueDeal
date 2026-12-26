-- TrueDeal P9.6B2 Bidirectional Cloud Sync Engine Schema Additions
-- Non-destructive incremental migration on top of P9.6A & P9.6B1.
-- DO NOT apply automatically without explicit operator approval.

alter table public.user_records
  add column if not exists revision integer not null default 1,
  add column if not exists content_hash text not null default '',
  add column if not exists deleted_at timestamptz,
  add column if not exists server_updated_at timestamptz not null default now();

alter table public.personal_context
  add column if not exists revision integer not null default 1,
  add column if not exists content_hash text not null default '',
  add column if not exists server_updated_at timestamptz not null default now();

create index if not exists idx_user_records_sync_cursor
  on public.user_records (user_id, server_updated_at asc, id asc);

create or replace function public.touch_server_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.server_updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_records_server_updated on public.user_records;
create trigger trg_user_records_server_updated
  before insert or update on public.user_records
  for each row execute function public.touch_server_updated_at();

drop trigger if exists trg_personal_context_server_updated on public.personal_context;
create trigger trg_personal_context_server_updated
  before insert or update on public.personal_context
  for each row execute function public.touch_server_updated_at();

create table if not exists public.sync_conflicts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_kind text not null check (
    record_kind in ('history', 'studio', 'twin', 'lifemap', 'radar', 'context')
  ),
  local_id text not null,
  base_revision integer,
  local_revision integer not null,
  remote_revision integer not null,
  local_payload jsonb not null,
  remote_payload jsonb not null,
  status text not null check (
    status in ('open', 'resolved_local', 'resolved_remote', 'resolved_manual')
  ) default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_sync_conflicts_user_status
  on public.sync_conflicts (user_id, status, created_at desc);

revoke all on public.sync_conflicts from anon;
grant select, insert, update, delete on public.sync_conflicts to authenticated;

alter table public.sync_conflicts enable row level security;

drop policy if exists "sync_conflicts_select_own" on public.sync_conflicts;
create policy "sync_conflicts_select_own" on public.sync_conflicts
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "sync_conflicts_insert_own" on public.sync_conflicts;
create policy "sync_conflicts_insert_own" on public.sync_conflicts
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "sync_conflicts_update_own" on public.sync_conflicts;
create policy "sync_conflicts_update_own" on public.sync_conflicts
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "sync_conflicts_delete_own" on public.sync_conflicts;
create policy "sync_conflicts_delete_own" on public.sync_conflicts
  for delete to authenticated
  using (auth.uid() = user_id);
