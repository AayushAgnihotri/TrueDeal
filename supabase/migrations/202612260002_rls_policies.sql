-- TrueDeal P9.6A Row Level Security Policies
-- Enforces strict per-user isolation on every user-owned table.

alter table public.profiles enable row level security;
alter table public.personal_context enable row level security;
alter table public.user_records enable row level security;
alter table public.record_links enable row level security;
alter table public.assumption_revisions enable row level security;

-- profiles (owner id = auth.uid())
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- personal_context (user_id = auth.uid())
create policy "personal_context_select_own" on public.personal_context
  for select using (auth.uid() = user_id);
create policy "personal_context_insert_own" on public.personal_context
  for insert with check (auth.uid() = user_id);
create policy "personal_context_update_own" on public.personal_context
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "personal_context_delete_own" on public.personal_context
  for delete using (auth.uid() = user_id);

-- user_records (user_id = auth.uid())
create policy "user_records_select_own" on public.user_records
  for select using (auth.uid() = user_id);
create policy "user_records_insert_own" on public.user_records
  for insert with check (auth.uid() = user_id);
create policy "user_records_update_own" on public.user_records
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_records_delete_own" on public.user_records
  for delete using (auth.uid() = user_id);

-- record_links (user_id = auth.uid())
create policy "record_links_select_own" on public.record_links
  for select using (auth.uid() = user_id);
create policy "record_links_insert_own" on public.record_links
  for insert with check (auth.uid() = user_id);
create policy "record_links_update_own" on public.record_links
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "record_links_delete_own" on public.record_links
  for delete using (auth.uid() = user_id);

-- assumption_revisions (user_id = auth.uid())
create policy "assumption_revisions_select_own" on public.assumption_revisions
  for select using (auth.uid() = user_id);
create policy "assumption_revisions_insert_own" on public.assumption_revisions
  for insert with check (auth.uid() = user_id);
create policy "assumption_revisions_update_own" on public.assumption_revisions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "assumption_revisions_delete_own" on public.assumption_revisions
  for delete using (auth.uid() = user_id);
