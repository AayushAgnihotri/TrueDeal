import { useAuthStore } from '@/src/store/authStore';
import {
  computeContentHash,
  loadSyncMetadata,
  metadataEntryKey,
  saveSyncMetadata,
} from './syncMetadata';
import { enqueueSyncChange } from './syncQueue';
import {
  ChangeOrigin,
  QueuedChange,
  SyncOperationType,
  SyncRecordKind,
} from './types';

function makeOpId(): string {
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface TrackMutationInput {
  recordKind: SyncRecordKind;
  localId: string;
  title: string;
  operation: SyncOperationType;
  payload: unknown;
  archived?: boolean;
  origin?: ChangeOrigin;
  ownerIdOverride?: string;
}

/**
 * Captures a local domain mutation into the authenticated user's durable sync outbox.
 * Remote sync applications (`origin === 'remote_sync'`) are never re-enqueued.
 */
export async function trackLocalMutation(
  input: TrackMutationInput,
): Promise<QueuedChange | null> {
  const origin: ChangeOrigin = input.origin ?? 'local_user';
  if (origin === 'remote_sync') {
    return null;
  }

  const ownerId =
    input.ownerIdOverride ?? useAuthStore.getState().user?.id ?? null;
  if (!ownerId) {
    // Guest mode: keep local data untouched and never enqueue under an arbitrary ID
    return null;
  }

  const meta = await loadSyncMetadata(ownerId);
  const key = metadataEntryKey(input.recordKind, input.localId);
  const prev = meta.entries[key];
  const contentHash = computeContentHash(input.payload);

  // Skip no-op updates if content hash and deletion state did not change
  if (
    prev &&
    prev.contentHash === contentHash &&
    input.operation !== 'DELETE' &&
    input.operation !== 'ARCHIVE' &&
    input.operation !== 'RESTORE'
  ) {
    return null;
  }

  const baseRevision = prev?.lastSyncedRevision ?? 0;
  const localRevision = Math.max(prev?.localRevision ?? 0, baseRevision) + 1;
  const now = new Date().toISOString();

  meta.entries[key] = {
    recordKind: input.recordKind,
    localId: input.localId,
    lastSyncedRevision: baseRevision,
    localRevision,
    remoteRevision: prev?.remoteRevision ?? 0,
    contentHash,
    deletedAt: input.operation === 'DELETE' ? now : undefined,
    updatedAt: now,
  };
  await saveSyncMetadata(meta);

  const change: QueuedChange = {
    opId: makeOpId(),
    ownerId,
    recordKind: input.recordKind,
    localId: input.localId,
    title: input.title,
    operation: input.operation,
    baseRevision,
    localRevision,
    contentHash,
    payloadSnapshot: input.payload,
    archived: Boolean(input.archived),
    createdAt: now,
    origin,
    retryCount: 0,
    status: 'pending',
  };

  await enqueueSyncChange(change);
  return change;
}
