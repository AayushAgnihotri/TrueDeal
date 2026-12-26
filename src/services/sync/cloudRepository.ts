import { getSupabaseClient } from '@/src/services/supabase';
import { SYNC_PAGE_SIZE } from './syncConfig';
import { CloudRecordEnvelope, QueuedChange } from './types';

export type PushResult =
  | { status: 'pushed'; remoteRevision: number; serverUpdatedAt: string }
  | {
      status: 'conflict';
      remoteRevision: number;
      remotePayload: unknown;
      remoteUpdatedAt: string;
    }
  | { status: 'error'; error: string };

/**
 * Pushes a single queued change to Supabase using the authenticated session.
 * Detects concurrent remote edits before overwriting.
 */
export async function pushChangeToCloud(
  userId: string,
  change: QueuedChange,
): Promise<PushResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { status: 'error', error: 'Supabase client is not configured.' };
  }

  if (change.recordKind === 'context') {
    const { data: existing, error: fetchErr } = await supabase
      .from('personal_context')
      .select('revision, content_hash, payload, updated_at, server_updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (fetchErr) {
      return { status: 'error', error: fetchErr.message };
    }

    if (
      existing &&
      typeof existing.revision === 'number' &&
      existing.revision > change.baseRevision &&
      existing.content_hash !== change.contentHash
    ) {
      return {
        status: 'conflict',
        remoteRevision: existing.revision,
        remotePayload: existing.payload,
        remoteUpdatedAt: existing.updated_at as string,
      };
    }

    const { data, error } = await supabase
      .from('personal_context')
      .upsert(
        {
          user_id: userId,
          schema_version: 1,
          preferred_currency:
            (change.payloadSnapshot as { preferredCurrency?: string })
              ?.preferredCurrency ?? 'USD',
          payload: change.payloadSnapshot,
          revision: change.localRevision,
          content_hash: change.contentHash,
          updated_at: change.createdAt,
        },
        { onConflict: 'user_id' },
      )
      .select('revision, server_updated_at')
      .single();

    if (error) return { status: 'error', error: error.message };
    return {
      status: 'pushed',
      remoteRevision: (data?.revision as number) ?? change.localRevision,
      serverUpdatedAt: (data?.server_updated_at as string) ?? change.createdAt,
    };
  }

  // user_records
  const { data: existing, error: fetchErr } = await supabase
    .from('user_records')
    .select('revision, content_hash, payload, updated_at, server_updated_at')
    .eq('user_id', userId)
    .eq('record_kind', change.recordKind)
    .eq('local_id', change.localId)
    .maybeSingle();

  if (fetchErr) {
    return { status: 'error', error: fetchErr.message };
  }

  if (
    existing &&
    typeof existing.revision === 'number' &&
    existing.revision > change.baseRevision &&
    existing.content_hash !== change.contentHash
  ) {
    return {
      status: 'conflict',
      remoteRevision: existing.revision,
      remotePayload: existing.payload,
      remoteUpdatedAt: existing.updated_at as string,
    };
  }

  const { data, error } = await supabase
    .from('user_records')
    .upsert(
      {
        user_id: userId,
        local_id: change.localId,
        record_kind: change.recordKind,
        title: change.title,
        schema_version: 1,
        payload: change.payloadSnapshot,
        archived: change.archived,
        revision: change.localRevision,
        content_hash: change.contentHash,
        deleted_at: change.operation === 'DELETE' ? change.createdAt : null,
        updated_at: change.createdAt,
      },
      { onConflict: 'user_id,record_kind,local_id' },
    )
    .select('revision, server_updated_at')
    .single();

  if (error) return { status: 'error', error: error.message };
  return {
    status: 'pushed',
    remoteRevision: (data?.revision as number) ?? change.localRevision,
    serverUpdatedAt: (data?.server_updated_at as string) ?? change.createdAt,
  };
}

/**
 * Fetches incremental changes from Supabase using pagination and server_updated_at cursor.
 */
export async function pullRecordsSince(
  userId: string,
  cursor: string | null,
  pageSize = SYNC_PAGE_SIZE,
): Promise<{
  records: CloudRecordEnvelope[];
  nextCursor: string | null;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { records: [], nextCursor: cursor, error: 'Not configured' };
  }

  const collected: CloudRecordEnvelope[] = [];
  let page = 0;
  let hasMore = true;

  while (hasMore) {
    let query = supabase
      .from('user_records')
      .select(
        'user_id, local_id, record_kind, title, schema_version, payload, archived, revision, content_hash, deleted_at, created_at, updated_at, server_updated_at',
      )
      .eq('user_id', userId)
      .order('server_updated_at', { ascending: true })
      .range(page * pageSize, (page + 1) * pageSize - 1);

    if (cursor) {
      query = query.gt('server_updated_at', cursor);
    }

    const { data, error } = await query;
    if (error) {
      return { records: collected, nextCursor: cursor, error: error.message };
    }

    const batch = (data ?? []) as CloudRecordEnvelope[];
    collected.push(...batch);
    hasMore = batch.length === pageSize;
    page += 1;
  }

  const nextCursor =
    collected.length > 0
      ? collected[collected.length - 1].server_updated_at
      : cursor;

  return { records: collected, nextCursor };
}

export async function pullPersonalContextSince(
  userId: string,
  cursor: string | null,
): Promise<{
  contextRow: {
    user_id: string;
    payload: unknown;
    revision: number;
    content_hash: string;
    updated_at: string;
    server_updated_at: string;
  } | null;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { contextRow: null, error: 'Not configured' };

  let query = supabase
    .from('personal_context')
    .select(
      'user_id, payload, revision, content_hash, updated_at, server_updated_at',
    )
    .eq('user_id', userId);

  if (cursor) {
    query = query.gt('server_updated_at', cursor);
  }

  const { data, error } = await query.maybeSingle();
  if (error) return { contextRow: null, error: error.message };
  return {
    contextRow: data as {
      user_id: string;
      payload: unknown;
      revision: number;
      content_hash: string;
      updated_at: string;
      server_updated_at: string;
    } | null,
  };
}
