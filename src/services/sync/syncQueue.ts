import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_BACKOFF_MS, MAX_SYNC_RETRIES } from './syncConfig';
import { QueuedChange, SyncRecordKind } from './types';

function queueKey(ownerId: string): string {
  return `truedeal.sync.queue.v1.${ownerId}`;
}

const DEPENDENCY_ORDER: Record<SyncRecordKind, number> = {
  context: 0,
  studio: 1,
  twin: 2,
  lifemap: 3,
  radar: 4,
  history: 5,
};

export function computeBackoffMs(retryCount: number): number {
  const exp = Math.min(6, Math.max(0, retryCount - 1));
  return BASE_BACKOFF_MS * Math.pow(2, exp);
}

export function sortQueueByDependency(queue: QueuedChange[]): QueuedChange[] {
  return [...queue].sort((a, b) => {
    const depDiff =
      DEPENDENCY_ORDER[a.recordKind] - DEPENDENCY_ORDER[b.recordKind];
    if (depDiff !== 0) return depDiff;
    return Date.parse(a.createdAt) - Date.parse(b.createdAt);
  });
}

export async function loadSyncQueue(ownerId: string): Promise<QueuedChange[]> {
  try {
    const raw = await AsyncStorage.getItem(queueKey(ownerId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as QueuedChange[]).filter(
      (item) => item && item.ownerId === ownerId && Boolean(item.opId),
    );
  } catch {
    return [];
  }
}

export async function saveSyncQueue(
  ownerId: string,
  queue: QueuedChange[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(queueKey(ownerId), JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Coalesces a new local change into the durable outbox without creating duplicate operations.
 */
export async function enqueueSyncChange(
  change: QueuedChange,
): Promise<QueuedChange[]> {
  const current = await loadSyncQueue(change.ownerId);
  const idx = current.findIndex(
    (c) =>
      c.recordKind === change.recordKind &&
      c.localId === change.localId &&
      c.status !== 'in_flight',
  );

  let next: QueuedChange[];
  if (idx >= 0) {
    const existing = current[idx];
    // If created locally and deleted before ever syncing, drop both
    if (existing.operation === 'CREATE' && change.operation === 'DELETE') {
      next = current.filter((_, i) => i !== idx);
    } else {
      const mergedOp =
        existing.operation === 'CREATE' && change.operation === 'UPDATE'
          ? 'CREATE'
          : change.operation;
      const updated: QueuedChange = {
        ...change,
        operation: mergedOp,
        baseRevision: existing.baseRevision,
        retryCount: 0,
        nextRetryAt: undefined,
        status: 'pending',
        lastError: undefined,
      };
      next = current.map((c, i) => (i === idx ? updated : c));
    }
  } else {
    next = [...current, change];
  }

  const sorted = sortQueueByDependency(next);
  await saveSyncQueue(change.ownerId, sorted);
  return sorted;
}

export async function markQueueItemResult(
  ownerId: string,
  opId: string,
  result: { ok: boolean; error?: string },
): Promise<QueuedChange[]> {
  const current = await loadSyncQueue(ownerId);
  let next: QueuedChange[];

  if (result.ok) {
    next = current.filter((c) => c.opId !== opId);
  } else {
    next = current.map((c) => {
      if (c.opId !== opId) return c;
      const retryCount = c.retryCount + 1;
      const nextRetryAt =
        retryCount <= MAX_SYNC_RETRIES
          ? new Date(Date.now() + computeBackoffMs(retryCount)).toISOString()
          : undefined;
      return {
        ...c,
        retryCount,
        nextRetryAt,
        status: 'failed',
        lastError: result.error ?? 'Sync failed',
      };
    });
  }

  await saveSyncQueue(ownerId, next);
  return next;
}

export async function resetFailedQueueItems(
  ownerId: string,
): Promise<QueuedChange[]> {
  const current = await loadSyncQueue(ownerId);
  const next = current.map((c) =>
    c.status === 'failed'
      ? {
          ...c,
          status: 'pending' as const,
          nextRetryAt: undefined,
          lastError: undefined,
        }
      : c,
  );
  await saveSyncQueue(ownerId, next);
  return next;
}
