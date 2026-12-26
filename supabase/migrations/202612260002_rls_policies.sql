-- TrueDeal P9.6A Row Level Security Policies
-- Enforces strict per-user isolation on every user-owned table and cross-record ownership.

revoke all on public.profiles from anon;
revoke all on public.personal_context from anon;
revoke all on public.user_records from anon;
revoke all on public.record_links from anon;
revoke all on public.assumption_revisions from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.personal_context to authenticated;
grant select, insert, update, delete on public.user_records to authenticated;
grant select, insert, update, delete on public.record_links to authenticated;
grant select, insert, update, delete on public.assumption_revisions to authenticated;

alter table public.profiles enable row level security;
alter table public.personal_context enable row level security;
alter table public.user_records enable row level security;
alter table public.record_links enable row level security;
alter table public.assumption_revisions enable row level security;

-- profiles (owner id = auth.uid())
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using (auth.uid() = id);

-- personal_context (user_id = auth.uid())
drop policy if exists "personal_context_select_own" on public.personal_context;
create policy "personal_context_select_own" on public.personal_context
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "personal_context_insert_own" on public.personal_context;
create policy "personal_context_insert_own" on public.personal_context
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "personal_context_update_own" on public.personal_context;
create policy "personal_context_update_own" on public.personal_context
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "personal_context_delete_own" on public.personal_context;
create policy "personal_context_delete_own" on public.personal_context
  for delete to authenticated
  using (auth.uid() = user_id);

-- user_records (user_id = auth.uid())
drop policy if exists "user_records_select_own" on public.user_records;
create policy "user_records_select_own" on public.user_records
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_records_insert_own" on public.user_records;
create policy "user_records_insert_own" on public.user_records
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_records_update_own" on public.user_records;
create policy "user_records_update_own" on public.user_records
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_records_delete_own" on public.user_records;
create policy "user_records_delete_own" on public.user_records
  for delete to authenticated
  using (auth.uid() = user_id);

-- record_links: must own row AND both source and target records (when in user_records)
drop policy if exists "record_links_select_own" on public.record_links;
create policy "record_links_select_own" on public.record_links
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "record_links_insert_own" on public.record_links;
create policy "record_links_insert_own" on public.record_links
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      source_kind = 'recurring'
      or exists (
        select 1 from public.user_records ur
        where ur.user_id = auth.uid()
          and ur.record_kind = source_kind
          and ur.local_id = source_local_id
      )
    )
    and (
      target_kind = 'recurring'
      or exists (
        select 1 from public.user_records ur
        where ur.user_id = auth.uid()
          and ur.record_kind = target_kind
          and ur.local_id = target_local_id
      )
    )
  );

drop policy if exists "record_links_update_own" on public.record_links;
create policy "record_links_update_own" on public.record_links
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      source_kind = 'recurring'
      or exists (
        select 1 from public.user_records ur
        where ur.user_id = auth.uid()
          and ur.record_kind = source_kind
          and ur.local_id = source_local_id
      )
    )
    and (
      target_kind = 'recurring'
      or exists (
        select 1 from public.user_records ur
        where ur.user_id = auth.uid()
          and ur.record_kind = target_kind
          and ur.local_id = target_local_id
      )
    )
  );

drop policy if exists "record_links_delete_own" on public.record_links;
create policy "record_links_delete_own" on public.record_links
  for delete to authenticated
  using (auth.uid() = user_id);

-- assumption_revisions: must own row AND referenced record or personal_context
drop policy if exists "assumption_revisions_select_own" on public.assumption_revisions;
create policy "assumption_revisions_select_own" on public.assumption_revisions
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "assumption_revisions_insert_own" on public.assumption_revisions;
create policy "assumption_revisions_insert_own" on public.assumption_revisions
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      (
        record_kind = 'context'
        and exists (
          select 1 from public.personal_context pc
          where pc.user_id = auth.uid()
        )
      )
      or (
        record_kind <> 'context'
        and exists (
          select 1 from public.user_records ur
          where ur.user_id = auth.uid()
            and ur.record_kind = record_kind
            and ur.local_id = record_local_id
        )
      )
    )
  );

drop policy if exists "assumption_revisions_update_own" on public.assumption_revisions;
create policy "assumption_revisions_update_own" on public.assumption_revisions
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      (
        record_kind = 'context'
        and exists (
          select 1 from public.personal_context pc
          where pc.user_id = auth.uid()
        )
      )
      or (
        record_kind <> 'context'
        and exists (
          select 1 from public.user_records ur
          where ur.user_id = auth.uid()
            and ur.record_kind = record_kind
            and ur.local_id = record_local_id
        )
      )
    )
  );

drop policy if exists "assumption_revisions_delete_own" on public.assumption_revisions;
create policy "assumption_revisions_delete_own" on public.assumption_revisions
  for delete to authenticated
  using (auth.uid() = user_id);
