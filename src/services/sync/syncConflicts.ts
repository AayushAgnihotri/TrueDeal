import AsyncStorage from '@react-native-async-storage/async-storage';
import { canonicalizeJson } from '@/src/services/migration';
import { SyncConflict } from './types';

function conflictsKey(ownerId: string): string {
  return `truedeal.sync.conflicts.v1.${ownerId}`;
}

export function extractChangedFields(
  localPayload: unknown,
  remotePayload: unknown,
): { changedFieldsLocal: string[]; changedFieldsRemote: string[] } {
  if (
    !localPayload ||
    !remotePayload ||
    typeof localPayload !== 'object' ||
    typeof remotePayload !== 'object'
  ) {
    return {
      changedFieldsLocal: ['payload'],
      changedFieldsRemote: ['payload'],
    };
  }
  const loc = localPayload as Record<string, unknown>;
  const rem = remotePayload as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(loc), ...Object.keys(rem)]));
  const diffKeys = keys.filter(
    (k) =>
      k !== 'updatedAt' &&
      k !== 'createdAt' &&
      canonicalizeJson(loc[k]) !== canonicalizeJson(rem[k]),
  );
  return {
    changedFieldsLocal: diffKeys,
    changedFieldsRemote: diffKeys,
  };
}

export async function loadSyncConflicts(
  ownerId: string,
): Promise<SyncConflict[]> {
  try {
    const raw = await AsyncStorage.getItem(conflictsKey(ownerId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as SyncConflict[]).filter((c) => c && c.ownerId === ownerId);
  } catch {
    return [];
  }
}

export async function saveSyncConflicts(
  ownerId: string,
  conflicts: SyncConflict[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      conflictsKey(ownerId),
      JSON.stringify(conflicts),
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function upsertOpenConflict(
  conflict: SyncConflict,
): Promise<SyncConflict[]> {
  const current = await loadSyncConflicts(conflict.ownerId);
  const idx = current.findIndex(
    (c) =>
      c.status === 'open' &&
      c.recordKind === conflict.recordKind &&
      c.localId === conflict.localId,
  );
  const next =
    idx >= 0
      ? current.map((c, i) => (i === idx ? conflict : c))
      : [conflict, ...current];
  await saveSyncConflicts(conflict.ownerId, next);
  return next;
}
