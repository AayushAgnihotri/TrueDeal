import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '@/src/services/supabase';
import { LocalMigrationSnapshot, MigrationProgressState } from './types';

export const MIGRATION_PROGRESS_STORAGE_KEY = 'truedeal.migration.v1';

export async function loadMigrationProgress(
  userId: string,
): Promise<MigrationProgressState> {
  try {
    const raw = await AsyncStorage.getItem(MIGRATION_PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MigrationProgressState;
      if (parsed.userId === userId) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted progress state
  }
  return {
    userId,
    status: 'idle',
    completedKeys: [],
    failedKeys: [],
    totalUnits: 0,
    updatedAt: new Date().toISOString(),
  };
}

async function saveMigrationProgress(
  progress: MigrationProgressState,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      MIGRATION_PROGRESS_STORAGE_KEY,
      JSON.stringify(progress),
    );
  } catch {
    // ignore quota errors
  }
}

export function recordUnitKey(kind: string, localId: string): string {
  return `rec:${kind}:${localId}`;
}

export async function runResumableMigration(
  userId: string,
  snapshot: LocalMigrationSnapshot,
  onProgress?: (state: MigrationProgressState) => void,
): Promise<MigrationProgressState> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const prev = await loadMigrationProgress(userId);
  const completedSet = new Set(prev.completedKeys);
  const failedMap = new Map<string, string>();

  const totalUnits =
    (snapshot.personalContext ? 1 : 0) +
    snapshot.userRecords.length +
    snapshot.recordLinks.length +
    snapshot.revisions.length;

  const emit = async (
    status: MigrationProgressState['status'],
  ): Promise<MigrationProgressState> => {
    const next: MigrationProgressState = {
      userId,
      status,
      completedKeys: Array.from(completedSet),
      failedKeys: Array.from(failedMap.entries()).map(([key, error]) => ({
        key,
        error,
      })),
      totalUnits,
      updatedAt: new Date().toISOString(),
    };
    await saveMigrationProgress(next);
    onProgress?.(next);
    return next;
  };

  await emit('in_progress');

  // 1. Personal Context
  if (snapshot.personalContext && !completedSet.has('ctx:personal')) {
    const { error } = await supabase.from('personal_context').upsert(
      {
        user_id: userId,
        schema_version: snapshot.personalContext.schemaVersion,
        preferred_currency: snapshot.personalContext.preferredCurrency,
        payload: snapshot.personalContext,
        updated_at: snapshot.personalContext.updatedAt,
      },
      { onConflict: 'user_id', ignoreDuplicates: true },
    );
    if (error) {
      failedMap.set('ctx:personal', error.message);
    } else {
      completedSet.add('ctx:personal');
      failedMap.delete('ctx:personal');
    }
    await emit('in_progress');
  }

  // 2. User Records (batched in chunks of 10, idempotent upsert)
  const pendingRecords = snapshot.userRecords.filter(
    (r) => !completedSet.has(recordUnitKey(r.record_kind, r.local_id)),
  );
  const BATCH_SIZE = 10;
  for (let i = 0; i < pendingRecords.length; i += BATCH_SIZE) {
    const batch = pendingRecords.slice(i, i + BATCH_SIZE);
    const rows = batch.map((r) => ({
      user_id: userId,
      local_id: r.local_id,
      record_kind: r.record_kind,
      title: r.title,
      schema_version: r.schema_version,
      payload: r.payload,
      archived: r.archived,
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));

    const { error } = await supabase.from('user_records').upsert(rows, {
      onConflict: 'user_id,record_kind,local_id',
      ignoreDuplicates: true,
    });

    if (error) {
      for (const r of batch) {
        failedMap.set(recordUnitKey(r.record_kind, r.local_id), error.message);
      }
    } else {
      for (const r of batch) {
        const k = recordUnitKey(r.record_kind, r.local_id);
        completedSet.add(k);
        failedMap.delete(k);
      }
    }
    await emit('in_progress');
  }

  // 3. Record Links
  const pendingLinks = snapshot.recordLinks.filter((l) => {
    const k = `link:${l.source_kind}:${l.source_local_id}:${l.target_kind}:${l.target_local_id}:${l.relationship}`;
    return !completedSet.has(k);
  });
  for (const l of pendingLinks) {
    const k = `link:${l.source_kind}:${l.source_local_id}:${l.target_kind}:${l.target_local_id}:${l.relationship}`;
    const { error } = await supabase.from('record_links').upsert(
      {
        user_id: userId,
        source_kind: l.source_kind,
        source_local_id: l.source_local_id,
        target_kind: l.target_kind,
        target_local_id: l.target_local_id,
        relationship: l.relationship,
      },
      {
        onConflict:
          'user_id,source_kind,source_local_id,target_kind,target_local_id,relationship',
        ignoreDuplicates: true,
      },
    );
    if (error) {
      failedMap.set(k, error.message);
    } else {
      completedSet.add(k);
      failedMap.delete(k);
    }
    await emit('in_progress');
  }

  // 4. Assumption Revisions
  const pendingRevs = snapshot.revisions.filter((rev) => {
    const k = `rev:${rev.record_kind}:${rev.record_local_id}:${rev.revision}:${rev.assumption_key}`;
    return !completedSet.has(k);
  });
  for (const rev of pendingRevs) {
    const k = `rev:${rev.record_kind}:${rev.record_local_id}:${rev.revision}:${rev.assumption_key}`;
    const { error } = await supabase.from('assumption_revisions').upsert(
      {
        user_id: userId,
        record_kind: rev.record_kind,
        record_local_id: rev.record_local_id,
        revision: rev.revision,
        assumption_key: rev.assumption_key,
        previous_value: rev.previous_value,
        new_value: rev.new_value,
        reason: rev.reason,
        source_type: rev.source_type,
        created_at: rev.created_at,
      },
      {
        onConflict:
          'user_id,record_kind,record_local_id,revision,assumption_key',
        ignoreDuplicates: true,
      },
    );
    if (error) {
      failedMap.set(k, error.message);
    } else {
      completedSet.add(k);
      failedMap.delete(k);
    }
    await emit('in_progress');
  }

  return emit(failedMap.size > 0 ? 'partial' : 'completed');
}
