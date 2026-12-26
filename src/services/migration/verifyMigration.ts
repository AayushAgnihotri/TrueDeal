import { getSupabaseClient } from '@/src/services/supabase';
import {
  CloudRecordKind,
  LocalMigrationSnapshot,
  MigrationMismatch,
  MigrationVerificationReport,
} from './types';

const KINDS: CloudRecordKind[] = [
  'history',
  'studio',
  'twin',
  'lifemap',
  'radar',
];

/**
 * Deterministic canonical JSON serialization with sorted object keys
 * so equivalent JSONB payloads compare identically regardless of key order.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${canonicalizeJson(obj[k])}`)
    .join(',')}}`;
}

function sameTimestamp(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return a === b;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isFinite(ta) && Number.isFinite(tb)) {
    return ta === tb;
  }
  return a === b;
}

/**
 * Reads back uploaded records through the authenticated user's Supabase client
 * and performs full canonical payload, metadata, link, revision, duplicate,
 * and ownership verification against the local snapshot.
 */
export async function verifyCloudMigration(
  userId: string,
  snapshot: LocalMigrationSnapshot,
): Promise<MigrationVerificationReport> {
  const mismatches: MigrationMismatch[] = [];
  const duplicateIds: string[] = [];
  let ownershipErrors = 0;

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      verified: false,
      personalContextMatched: false,
      counts: [],
      linksLocal: snapshot.recordLinks.length,
      linksCloud: 0,
      revisionsLocal: snapshot.revisions.length,
      revisionsCloud: 0,
      mismatches: [
        {
          module: 'personal_context',
          recordId: 'client',
          reason: 'Supabase client not configured.',
        },
      ],
      duplicateIds,
      ownershipErrors,
      error: 'Supabase client not configured.',
    };
  }

  // 1. Verify Personal Context
  const { data: ctxRow, error: ctxErr } = await supabase
    .from('personal_context')
    .select('id, user_id, schema_version, preferred_currency, payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (ctxErr) {
    return {
      verified: false,
      personalContextMatched: false,
      counts: [],
      linksLocal: snapshot.recordLinks.length,
      linksCloud: 0,
      revisionsLocal: snapshot.revisions.length,
      revisionsCloud: 0,
      mismatches: [
        {
          module: 'personal_context',
          recordId: 'personal-context',
          reason: ctxErr.message,
        },
      ],
      duplicateIds,
      ownershipErrors,
      error: ctxErr.message,
    };
  }

  let personalContextMatched = true;
  if (snapshot.personalContext) {
    if (!ctxRow) {
      personalContextMatched = false;
      mismatches.push({
        module: 'personal_context',
        recordId: 'personal-context',
        reason: 'Missing personal_context row in cloud.',
      });
    } else {
      if (ctxRow.user_id !== userId) {
        ownershipErrors += 1;
        personalContextMatched = false;
        mismatches.push({
          module: 'personal_context',
          recordId: 'personal-context',
          reason: 'Ownership mismatch on personal_context.',
        });
      }
      if (
        ctxRow.schema_version !== snapshot.personalContext.schemaVersion ||
        ctxRow.preferred_currency !== snapshot.personalContext.preferredCurrency ||
        canonicalizeJson(ctxRow.payload) !==
          canonicalizeJson(snapshot.personalContext)
      ) {
        personalContextMatched = false;
        mismatches.push({
          module: 'personal_context',
          recordId: 'personal-context',
          reason: 'Personal Context payload or metadata differs from local snapshot.',
        });
      }
    }
  }

  // 2. Verify all user_records (IDs, duplicates, ownership, schema_version, archived, timestamps, JSONB payload)
  const { data: cloudRecords, error: recErr } = await supabase
    .from('user_records')
    .select(
      'user_id, local_id, record_kind, title, schema_version, payload, archived, created_at, updated_at',
    )
    .eq('user_id', userId);

  if (recErr) {
    return {
      verified: false,
      personalContextMatched,
      counts: [],
      linksLocal: snapshot.recordLinks.length,
      linksCloud: 0,
      revisionsLocal: snapshot.revisions.length,
      revisionsCloud: 0,
      mismatches: [
        ...mismatches,
        {
          module: 'studio',
          recordId: 'user_records',
          reason: recErr.message,
        },
      ],
      duplicateIds,
      ownershipErrors,
      error: recErr.message,
    };
  }

  interface CloudRecordRow {
    user_id: string;
    local_id: string;
    record_kind: CloudRecordKind;
    title: string;
    schema_version: number;
    payload: unknown;
    archived: boolean;
    created_at: string;
    updated_at: string;
  }

  const cloudMap = new Map<string, CloudRecordRow>();
  const cloudCountByKind = new Map<CloudRecordKind, number>();
  for (const k of KINDS) cloudCountByKind.set(k, 0);

  for (const rawRow of (cloudRecords ?? []) as CloudRecordRow[]) {
    if (rawRow.user_id !== userId) {
      ownershipErrors += 1;
      mismatches.push({
        module: rawRow.record_kind,
        recordId: rawRow.local_id,
        reason: 'Record returned with mismatched user_id.',
      });
    }
    const compositeKey = `${rawRow.record_kind}:${rawRow.local_id}`;
    cloudCountByKind.set(
      rawRow.record_kind,
      (cloudCountByKind.get(rawRow.record_kind) ?? 0) + 1,
    );
    if (cloudMap.has(compositeKey)) {
      duplicateIds.push(compositeKey);
      mismatches.push({
        module: rawRow.record_kind,
        recordId: rawRow.local_id,
        reason: 'Duplicate cloud record detected for same ID.',
      });
    } else {
      cloudMap.set(compositeKey, rawRow);
    }
  }

  const counts = KINDS.map((kind) => {
    const localRows = snapshot.userRecords.filter((r) => r.record_kind === kind);
    const missingIds: string[] = [];

    for (const local of localRows) {
      const key = `${kind}:${local.local_id}`;
      const cloud = cloudMap.get(key);
      if (!cloud) {
        missingIds.push(local.local_id);
        mismatches.push({
          module: kind,
          recordId: local.local_id,
          reason: 'Missing record in cloud.',
        });
        continue;
      }

      if (cloud.schema_version !== local.schema_version) {
        mismatches.push({
          module: kind,
          recordId: local.local_id,
          reason: `Schema version mismatch (local v${local.schema_version}, cloud v${cloud.schema_version}).`,
        });
      }
      if (cloud.archived !== local.archived) {
        mismatches.push({
          module: kind,
          recordId: local.local_id,
          reason: 'Archived status mismatch.',
        });
      }
      if (
        !sameTimestamp(cloud.created_at, local.created_at) ||
        !sameTimestamp(cloud.updated_at, local.updated_at)
      ) {
        mismatches.push({
          module: kind,
          recordId: local.local_id,
          reason: 'Timestamp mismatch between local and cloud record.',
        });
      }
      if (canonicalizeJson(cloud.payload) !== canonicalizeJson(local.payload)) {
        mismatches.push({
          module: kind,
          recordId: local.local_id,
          reason: 'JSONB payload mismatch (same ID, different content).',
        });
      }
    }

    return {
      kind,
      localCount: localRows.length,
      cloudCount: cloudCountByKind.get(kind) ?? 0,
      missingIds,
    };
  });

  // 3. Verify every record_link and both endpoints
  const { data: cloudLinksRaw } = await supabase
    .from('record_links')
    .select(
      'user_id, source_kind, source_local_id, target_kind, target_local_id, relationship',
    )
    .eq('user_id', userId);

  const cloudLinks = (cloudLinksRaw ?? []) as {
    user_id: string;
    source_kind: string;
    source_local_id: string;
    target_kind: string;
    target_local_id: string;
    relationship: string;
  }[];

  const cloudLinkKeys = new Set<string>();
  for (const l of cloudLinks) {
    if (l.user_id !== userId) {
      ownershipErrors += 1;
      mismatches.push({
        module: 'record_links',
        recordId: `${l.source_local_id}->${l.target_local_id}`,
        reason: 'Ownership mismatch on record_link.',
      });
    }
    const lk = `${l.source_kind}:${l.source_local_id}->${l.target_kind}:${l.target_local_id}:${l.relationship}`;
    if (cloudLinkKeys.has(lk)) {
      duplicateIds.push(`link:${lk}`);
      mismatches.push({
        module: 'record_links',
        recordId: lk,
        reason: 'Duplicate record_link in cloud.',
      });
    }
    cloudLinkKeys.add(lk);
  }

  for (const localLink of snapshot.recordLinks) {
    const lk = `${localLink.source_kind}:${localLink.source_local_id}->${localLink.target_kind}:${localLink.target_local_id}:${localLink.relationship}`;
    if (!cloudLinkKeys.has(lk)) {
      mismatches.push({
        module: 'record_links',
        recordId: lk,
        reason: 'Missing or mismatched relationship link in cloud.',
      });
    }
  }

  // 4. Verify every assumption_revision and its full contents
  const { data: cloudRevsRaw } = await supabase
    .from('assumption_revisions')
    .select(
      'user_id, record_kind, record_local_id, revision, assumption_key, previous_value, new_value, reason, source_type',
    )
    .eq('user_id', userId);

  const cloudRevs = (cloudRevsRaw ?? []) as {
    user_id: string;
    record_kind: string;
    record_local_id: string;
    revision: number;
    assumption_key: string;
    previous_value: unknown;
    new_value: unknown;
    reason: string;
    source_type: string;
  }[];

  const cloudRevMap = new Map<string, (typeof cloudRevs)[number]>();
  for (const rev of cloudRevs) {
    if (rev.user_id !== userId) {
      ownershipErrors += 1;
      mismatches.push({
        module: 'assumption_revisions',
        recordId: `${rev.record_local_id}:r${rev.revision}`,
        reason: 'Ownership mismatch on assumption_revision.',
      });
    }
    const rk = `${rev.record_kind}:${rev.record_local_id}:${rev.revision}:${rev.assumption_key}`;
    if (cloudRevMap.has(rk)) {
      duplicateIds.push(`rev:${rk}`);
      mismatches.push({
        module: 'assumption_revisions',
        recordId: rk,
        reason: 'Duplicate assumption_revision in cloud.',
      });
    } else {
      cloudRevMap.set(rk, rev);
    }
  }

  for (const localRev of snapshot.revisions) {
    const rk = `${localRev.record_kind}:${localRev.record_local_id}:${localRev.revision}:${localRev.assumption_key}`;
    const cloudRev = cloudRevMap.get(rk);
    if (!cloudRev) {
      mismatches.push({
        module: 'assumption_revisions',
        recordId: rk,
        reason: 'Missing assumption_revision in cloud.',
      });
      continue;
    }
    if (
      canonicalizeJson(cloudRev.previous_value) !==
        canonicalizeJson(localRev.previous_value) ||
      canonicalizeJson(cloudRev.new_value) !==
        canonicalizeJson(localRev.new_value) ||
      cloudRev.reason !== localRev.reason ||
      cloudRev.source_type !== localRev.source_type
    ) {
      mismatches.push({
        module: 'assumption_revisions',
        recordId: rk,
        reason: 'Assumption revision contents differ from local snapshot.',
      });
    }
  }

  const verified =
    personalContextMatched &&
    mismatches.length === 0 &&
    duplicateIds.length === 0 &&
    ownershipErrors === 0;

  return {
    verified,
    personalContextMatched,
    counts,
    linksLocal: snapshot.recordLinks.length,
    linksCloud: cloudLinks.length,
    revisionsLocal: snapshot.revisions.length,
    revisionsCloud: cloudRevs.length,
    mismatches,
    duplicateIds,
    ownershipErrors,
  };
}
