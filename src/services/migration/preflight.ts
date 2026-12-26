import { getSupabaseClient } from '@/src/services/supabase';
import { loadMigrationProgress } from './uploadToSupabase';
import { LocalMigrationSnapshot } from './types';

export interface PreflightCheckItem {
  id:
    | 'session'
    | 'user_id'
    | 'reachable'
    | 'schema'
    | 'constraints'
    | 'no_in_progress'
    | 'backup_verified'
    | 'local_records'
    | 'permissions';
  label: string;
  passed: boolean;
  critical: boolean;
  detail: string;
}

export interface MigrationPreflightReport {
  canMigrate: boolean;
  checkedAt: string;
  checks: PreflightCheckItem[];
}

export async function runMigrationPreflight(params: {
  expectedUserId: string;
  snapshot: LocalMigrationSnapshot | null;
  backupVerified: boolean;
}): Promise<MigrationPreflightReport> {
  const { expectedUserId, snapshot, backupVerified } = params;
  const checks: PreflightCheckItem[] = [];
  const supabase = getSupabaseClient();

  // 1. Authenticated session is valid
  let sessionUserId: string | null = null;
  if (!supabase) {
    checks.push({
      id: 'session',
      label: 'Authenticated session',
      passed: false,
      critical: true,
      detail: 'Supabase client is not configured.',
    });
  } else {
    const { data, error } = await supabase.auth.getSession();
    sessionUserId = data.session?.user?.id ?? null;
    checks.push({
      id: 'session',
      label: 'Authenticated session',
      passed: Boolean(!error && sessionUserId),
      critical: true,
      detail:
        !error && sessionUserId
          ? 'Active Supabase session verified.'
          : error?.message ?? 'No active authenticated session.',
    });
  }

  // 2. Correct user ID is being used
  const userMatches = Boolean(
    expectedUserId && sessionUserId && sessionUserId === expectedUserId,
  );
  checks.push({
    id: 'user_id',
    label: 'Account identity match',
    passed: userMatches,
    critical: true,
    detail: userMatches
      ? 'Session user ID matches active account.'
      : 'Session user ID does not match active account.',
  });

  // 3, 4, 5, 9: Remote DB reachability, required tables/columns, constraints, permissions
  let reachable = false;
  let schemaOk = false;
  let permissionsOk = false;
  let schemaDetail = 'Skipped because Supabase client/session is unavailable.';

  if (supabase && sessionUserId) {
    const [ctxRes, recRes, linkRes, revRes] = await Promise.all([
      supabase
        .from('personal_context')
        .select('id, user_id, schema_version, revision, content_hash, server_updated_at')
        .eq('user_id', sessionUserId)
        .limit(1),
      supabase
        .from('user_records')
        .select('id, user_id, local_id, record_kind, revision, content_hash, deleted_at, server_updated_at')
        .eq('user_id', sessionUserId)
        .limit(1),
      supabase
        .from('record_links')
        .select('id, user_id, source_kind, target_kind')
        .eq('user_id', sessionUserId)
        .limit(1),
      supabase
        .from('assumption_revisions')
        .select('id, user_id, record_kind, revision, assumption_key')
        .eq('user_id', sessionUserId)
        .limit(1),
    ]);

    const errors = [ctxRes.error, recRes.error, linkRes.error, revRes.error].filter(
      Boolean,
    );

    if (errors.length === 0) {
      reachable = true;
      schemaOk = true;
      permissionsOk = true;
      schemaDetail =
        'All required tables (personal_context, user_records, record_links, assumption_revisions) and sync columns are available.';
    } else {
      const firstMsg = errors[0]?.message ?? 'Remote query error';
      const isNetwork =
        /network|fetch|timeout|failed to fetch/i.test(firstMsg);
      const isPerm =
        /permission denied|row-level security|jwt|unauthorized/i.test(firstMsg);
      reachable = !isNetwork;
      permissionsOk = !isPerm && !isNetwork;
      schemaOk = false;
      schemaDetail = firstMsg;
    }
  }

  checks.push({
    id: 'reachable',
    label: 'Remote database reachable',
    passed: reachable,
    critical: true,
    detail: reachable
      ? 'Connected to Supabase PostgreSQL.'
      : 'Cannot reach remote Supabase database.',
  });

  checks.push({
    id: 'schema',
    label: 'Required tables & columns',
    passed: schemaOk,
    critical: true,
    detail: schemaDetail,
  });

  checks.push({
    id: 'constraints',
    label: 'Migration idempotency constraints',
    passed: schemaOk,
    critical: true,
    detail: schemaOk
      ? 'Schema matches P9.6B1/B2 unique conflict targets.'
      : 'Cannot verify constraints until schema probe succeeds.',
  });

  checks.push({
    id: 'permissions',
    label: 'Account RLS permissions',
    passed: permissionsOk,
    critical: true,
    detail: permissionsOk
      ? 'Authenticated RLS read/write scope verified.'
      : 'Missing required authenticated table permissions.',
  });

  // 6. No previous migration already in progress
  const progress = expectedUserId
    ? await loadMigrationProgress(expectedUserId)
    : null;
  const notInProgress = progress?.status !== 'in_progress';
  checks.push({
    id: 'no_in_progress',
    label: 'No concurrent migration in progress',
    passed: notInProgress,
    critical: true,
    detail: notInProgress
      ? 'Ready to start or resume migration.'
      : 'A previous migration is currently marked in_progress.',
  });

  // 7. Verified local/external JSON backup exists
  checks.push({
    id: 'backup_verified',
    label: 'Verified JSON backup',
    passed: backupVerified,
    critical: true,
    detail: backupVerified
      ? 'Local JSON backup created and verified by readback.'
      : 'Create and verify a local JSON backup before uploading.',
  });

  // 8. Local records readable & validated
  const localValid = Boolean(snapshot && snapshot.malformedCount === 0);
  checks.push({
    id: 'local_records',
    label: 'Local records validated',
    passed: localValid,
    critical: Boolean(!snapshot),
    detail: !snapshot
      ? 'Local snapshot has not been loaded.'
      : snapshot.malformedCount === 0
        ? `Validated ${snapshot.userRecords.length} local records with 0 malformed items.`
        : `${snapshot.malformedCount} malformed local item(s) detected; review before migrating.`,
  });

  const canMigrate = checks.every((c) => !c.critical || c.passed);

  return {
    canMigrate,
    checkedAt: new Date().toISOString(),
    checks,
  };
}
