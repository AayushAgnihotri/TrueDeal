-- TrueDeal P9.6B1 Idempotency Constraint for Safe Resumable Migration
-- Non-destructive additive migration on assumption_revisions.

alter table public.assumption_revisions
  drop constraint if exists assumption_revisions_unique_rev;

alter table public.assumption_revisions
  add constraint assumption_revisions_unique_rev
  unique (user_id, record_kind, record_local_id, revision, assumption_key);
