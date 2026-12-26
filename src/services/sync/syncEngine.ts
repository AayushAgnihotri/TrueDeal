import {
  pullPersonalContextSince,
  pullRecordsSince,
  pushChangeToCloud,
} from './cloudRepository';
import { applyRemoteRecordToLocal } from './localRepository';
import { isCloudSyncRolloutEnabled, SYNC_PAGE_SIZE } from './syncConfig';
import {
  extractChangedFields,
  loadSyncConflicts,
  saveSyncConflicts,
  upsertOpenConflict,
} from './syncConflicts';
import {
  computeContentHash,
  loadSyncMetadata,
  metadataEntryKey,
  saveSyncMetadata,
} from './syncMetadata';
import {
  enqueueSyncChange,
  loadSyncQueue,
  markQueueItemResult,
  saveSyncQueue,
} from './syncQueue';
import {
  ConflictResolutionChoice,
  SyncConflict,
  SyncRecordKind,
} from './types';

const activeSyncAccounts = new Set<string>();

export interface SyncRunResult {
  ran: boolean;
  skippedReason?: string;
  pushedCount: number;
  pulledCount: number;
  failedCount: number;
  conflictsDetected: number;
  error?: string;
}

export async function runBidirectionalSync(
  userId: string,
  options: { bypassRolloutGate?: boolean } = {},
): Promise<SyncRunResult> {
  if (!userId) {
    return {
      ran: false,
      skippedReason: 'No authenticated user',
      pushedCount: 0,
      pulledCount: 0,
      failedCount: 0,
      conflictsDetected: 0,
    };
  }

  if (!options.bypassRolloutGate && !(await isCloudSyncRolloutEnabled())) {
    return {
      ran: false,
      skippedReason: 'Cloud sync rollout gate is disabled',
      pushedCount: 0,
      pulledCount: 0,
      failedCount: 0,
      conflictsDetected: 0,
    };
  }

  if (activeSyncAccounts.has(userId)) {
    return {
      ran: false,
      skippedReason: 'Sync already in progress for account',
      pushedCount: 0,
      pulledCount: 0,
      failedCount: 0,
      conflictsDetected: 0,
    };
  }

  activeSyncAccounts.add(userId);
  let pushedCount = 0;
  let pulledCount = 0;
  let failedCount = 0;
  let conflictsDetected = 0;

  try {
    const meta = await loadSyncMetadata(userId);
    let queue = await loadSyncQueue(userId);
    const nowMs = Date.now();

    // 1. Push pending & due local changes
    for (const change of queue) {
      if (
        change.status === 'failed' &&
        change.nextRetryAt &&
        Date.parse(change.nextRetryAt) > nowMs
      ) {
        failedCount += 1;
        continue;
      }

      const pushRes = await pushChangeToCloud(userId, change);
      if (pushRes.status === 'pushed') {
        pushedCount += 1;
        const mKey = metadataEntryKey(change.recordKind, change.localId);
        meta.entries[mKey] = {
          recordKind: change.recordKind,
          localId: change.localId,
          lastSyncedRevision: pushRes.remoteRevision,
          localRevision: pushRes.remoteRevision,
          remoteRevision: pushRes.remoteRevision,
          contentHash: change.contentHash,
          deletedAt:
            change.operation === 'DELETE' ? change.createdAt : undefined,
          updatedAt: change.createdAt,
        };
        await saveSyncMetadata(meta);
        queue = await markQueueItemResult(userId, change.opId, { ok: true });
      } else if (pushRes.status === 'conflict') {
        conflictsDetected += 1;
        const { changedFieldsLocal, changedFieldsRemote } =
          extractChangedFields(change.payloadSnapshot, pushRes.remotePayload);
        await upsertOpenConflict({
          id: `conf-${change.recordKind}-${change.localId}`,
          ownerId: userId,
          recordKind: change.recordKind,
          localId: change.localId,
          title: change.title,
          baseRevision: change.baseRevision,
          localRevision: change.localRevision,
          remoteRevision: pushRes.remoteRevision,
          localPayload: change.payloadSnapshot,
          remotePayload: pushRes.remotePayload,
          localUpdatedAt: change.createdAt,
          remoteUpdatedAt: pushRes.remoteUpdatedAt,
          changedFieldsLocal,
          changedFieldsRemote,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
        // Remove blocked op from active retry queue until user resolves conflict
        queue = await markQueueItemResult(userId, change.opId, { ok: true });
      } else {
        failedCount += 1;
        queue = await markQueueItemResult(userId, change.opId, {
          ok: false,
          error: pushRes.error,
        });
      }
    }

    // 2. Pull incremental remote changes (Personal Context + paginated user_records)
    const openConflicts = (await loadSyncConflicts(userId)).filter(
      (c) => c.status === 'open',
    );
    const openConflictKeys = new Set(
      openConflicts.map((c) => metadataEntryKey(c.recordKind, c.localId)),
    );
    const pendingQueueKeys = new Set(
      (await loadSyncQueue(userId)).map((q) =>
        metadataEntryKey(q.recordKind, q.localId),
      ),
    );

    const ctxPull = await pullPersonalContextSince(
      userId,
      meta.lastSyncedCursor,
    );
    let newestCursor = meta.lastSyncedCursor;

    if (ctxPull.contextRow) {
      const mKey = metadataEntryKey('context', 'personal-context');
      const localEntry = meta.entries[mKey];
      const remoteHash =
        ctxPull.contextRow.content_hash ||
        computeContentHash(ctxPull.contextRow.payload);

      if (
        !openConflictKeys.has(mKey) &&
        !pendingQueueKeys.has(mKey) &&
        (!localEntry || localEntry.contentHash !== remoteHash)
      ) {
        await applyRemoteRecordToLocal(
          'context',
          'personal-context',
          ctxPull.contextRow.payload,
          false,
        );
        pulledCount += 1;
        meta.entries[mKey] = {
          recordKind: 'context',
          localId: 'personal-context',
          lastSyncedRevision: ctxPull.contextRow.revision ?? 1,
          localRevision: ctxPull.contextRow.revision ?? 1,
          remoteRevision: ctxPull.contextRow.revision ?? 1,
          contentHash: remoteHash,
          updatedAt: ctxPull.contextRow.updated_at,
        };
      }
      if (
        !newestCursor ||
        ctxPull.contextRow.server_updated_at > newestCursor
      ) {
        newestCursor = ctxPull.contextRow.server_updated_at;
      }
    }

    const recPull = await pullRecordsSince(
      userId,
      meta.lastSyncedCursor,
      SYNC_PAGE_SIZE,
    );
    if (recPull.error) {
      return {
        ran: true,
        pushedCount,
        pulledCount,
        failedCount,
        conflictsDetected,
        error: recPull.error,
      };
    }

    for (const remote of recPull.records) {
      const kind = remote.record_kind as SyncRecordKind;
      const mKey = metadataEntryKey(kind, remote.local_id);
      if (openConflictKeys.has(mKey) || pendingQueueKeys.has(mKey)) {
        continue;
      }
      const localEntry = meta.entries[mKey];
      const remoteHash =
        remote.content_hash || computeContentHash(remote.payload);
      const isDeleted = Boolean(remote.deleted_at);

      // Do not overwrite newer local record with older remote snapshot
      if (
        localEntry &&
        localEntry.localRevision > remote.revision &&
        !isDeleted
      ) {
        continue;
      }

      if (
        !localEntry ||
        localEntry.contentHash !== remoteHash ||
        Boolean(localEntry.deletedAt) !== isDeleted
      ) {
        await applyRemoteRecordToLocal(
          kind,
          remote.local_id,
          remote.payload,
          isDeleted,
        );
        pulledCount += 1;
        meta.entries[mKey] = {
          recordKind: kind,
          localId: remote.local_id,
          lastSyncedRevision: remote.revision,
          localRevision: remote.revision,
          remoteRevision: remote.revision,
          contentHash: remoteHash,
          deletedAt: remote.deleted_at ?? undefined,
          updatedAt: remote.updated_at,
        };
      }
    }

    if (
      recPull.nextCursor &&
      (!newestCursor || recPull.nextCursor > newestCursor)
    ) {
      newestCursor = recPull.nextCursor;
    }

    meta.lastSyncedCursor = newestCursor;
    if (failedCount === 0) {
      meta.lastSuccessfulSyncAt = new Date().toISOString();
    }
    await saveSyncMetadata(meta);

    return {
      ran: true,
      pushedCount,
      pulledCount,
      failedCount,
      conflictsDetected,
    };
  } finally {
    activeSyncAccounts.delete(userId);
  }
}

export async function resolveConflictChoice(
  userId: string,
  conflictId: string,
  choice: ConflictResolutionChoice,
  manualPayload?: unknown,
): Promise<SyncConflict | null> {
  const conflicts = await loadSyncConflicts(userId);
  const target = conflicts.find((c) => c.id === conflictId);
  if (!target) return null;

  const now = new Date().toISOString();
  const meta = await loadSyncMetadata(userId);
  const mKey = metadataEntryKey(target.recordKind, target.localId);

  if (choice === 'keep_remote') {
    await applyRemoteRecordToLocal(
      target.recordKind,
      target.localId,
      target.remotePayload,
      false,
    );
    const remHash = computeContentHash(target.remotePayload);
    meta.entries[mKey] = {
      recordKind: target.recordKind,
      localId: target.localId,
      lastSyncedRevision: target.remoteRevision,
      localRevision: target.remoteRevision,
      remoteRevision: target.remoteRevision,
      contentHash: remHash,
      updatedAt: target.remoteUpdatedAt,
    };
    await saveSyncMetadata(meta);
  } else {
    const chosenPayload =
      choice === 'manual' && manualPayload !== undefined
        ? manualPayload
        : target.localPayload;
    if (choice === 'manual' && manualPayload !== undefined) {
      await applyRemoteRecordToLocal(
        target.recordKind,
        target.localId,
        chosenPayload,
        false,
      );
    }
    const nextRev =
      Math.max(target.localRevision, target.remoteRevision) + 1;
    const hash = computeContentHash(chosenPayload);
    meta.entries[mKey] = {
      recordKind: target.recordKind,
      localId: target.localId,
      lastSyncedRevision: target.remoteRevision,
      localRevision: nextRev,
      remoteRevision: target.remoteRevision,
      contentHash: hash,
      updatedAt: now,
    };
    await saveSyncMetadata(meta);

    await enqueueSyncChange({
      opId: `op-res-${Date.now().toString(36)}`,
      ownerId: userId,
      recordKind: target.recordKind,
      localId: target.localId,
      title: target.title,
      operation: 'UPDATE',
      baseRevision: target.remoteRevision,
      localRevision: nextRev,
      contentHash: hash,
      payloadSnapshot: chosenPayload,
      archived: false,
      createdAt: now,
      origin: 'conflict_resolution',
      retryCount: 0,
      status: 'pending',
    });
  }

  const resolvedStatus: SyncConflict['status'] =
    choice === 'keep_local'
      ? 'resolved_local'
      : choice === 'keep_remote'
        ? 'resolved_remote'
        : 'resolved_manual';

  const updated: SyncConflict = {
    ...target,
    status: resolvedStatus,
    resolvedAt: now,
  };
  await saveSyncConflicts(
    userId,
    conflicts.map((c) => (c.id === conflictId ? updated : c)),
  );
  return updated;
}
