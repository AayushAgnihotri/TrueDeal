import AsyncStorage from '@react-native-async-storage/async-storage';
import { canonicalizeJson } from '@/src/services/migration';
import { AccountSyncMetadata, SyncRecordKind } from './types';

function metaKey(ownerId: string): string {
  return `truedeal.sync.meta.v1.${ownerId}`;
}

export function metadataEntryKey(
  recordKind: SyncRecordKind,
  localId: string,
): string {
  return `${recordKind}:${localId}`;
}

/**
 * Deterministic 64-bit FNV-1a hex content hash over canonicalized JSON.
 */
export function computeContentHash(payload: unknown): string {
  const str = canonicalizeJson(payload);
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function loadSyncMetadata(
  ownerId: string,
): Promise<AccountSyncMetadata> {
  try {
    const raw = await AsyncStorage.getItem(metaKey(ownerId));
    if (raw) {
      const parsed = JSON.parse(raw) as AccountSyncMetadata;
      if (parsed.ownerId === ownerId) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt metadata
  }
  return {
    ownerId,
    lastSyncedCursor: null,
    lastSuccessfulSyncAt: null,
    autoSyncPaused: false,
    entries: {},
  };
}

export async function saveSyncMetadata(
  meta: AccountSyncMetadata,
): Promise<void> {
  try {
    await AsyncStorage.setItem(metaKey(meta.ownerId), JSON.stringify(meta));
  } catch {
    // ignore quota errors
  }
}
