import { create } from 'zustand';
import { useAuthStore } from '@/src/store/authStore';
import { trackLocalMutation } from './changeTracker';
import { clearSensitiveAccountCaches } from './localRepository';
import { registerMutationListener } from './mutationBus';
import {
  isCloudSyncRolloutEnabled,
  setCloudSyncRolloutEnabled,
  SYNC_DEBOUNCE_MS,
} from './syncConfig';
import { loadSyncConflicts } from './syncConflicts';
import { resolveConflictChoice, runBidirectionalSync } from './syncEngine';
import { loadSyncMetadata, saveSyncMetadata } from './syncMetadata';
import { loadSyncQueue, resetFailedQueueItems } from './syncQueue';
import { deriveSyncStateLabel, SyncStoreState } from './syncStatus';
import { SyncActivityEntry } from './types';

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function pushActivity(
  list: SyncActivityEntry[],
  action: string,
  detail: string,
  status: SyncActivityEntry['status'],
): SyncActivityEntry[] {
  const entry: SyncActivityEntry = {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    action,
    detail,
    status,
  };
  return [entry, ...list].slice(0, 30);
}

export const useSyncStore = create<SyncStoreState>((set, get) => ({
  ownerId: null,
  online: true,
  rolloutEnabled: false,
  autoSyncPaused: false,
  isSynchronizing: false,
  statusLabel: 'saved_locally',
  lastSyncedAt: null,
  lastFailedSyncAt: null,
  lastPulledCount: 0,
  pendingCount: 0,
  failedCount: 0,
  conflictCount: 0,
  conflicts: [],
  activity: [],

  refreshIndicators: async (explicitOwnerId) => {
    const ownerId =
      explicitOwnerId !== undefined
        ? explicitOwnerId
        : (useAuthStore.getState().user?.id ?? null);
    const rolloutEnabled = await isCloudSyncRolloutEnabled();

    if (!ownerId) {
      set({
        ownerId: null,
        rolloutEnabled,
        pendingCount: 0,
        failedCount: 0,
        conflictCount: 0,
        conflicts: [],
        lastSyncedAt: null,
        statusLabel: 'saved_locally',
      });
      return;
    }

    const [queue, meta, conflicts] = await Promise.all([
      loadSyncQueue(ownerId),
      loadSyncMetadata(ownerId),
      loadSyncConflicts(ownerId),
    ]);
    const openConflicts = conflicts.filter((c) => c.status === 'open');
    const failedCount = queue.filter((q) => q.status === 'failed').length;
    const pendingCount = queue.length;

    set((s) => ({
      ownerId,
      rolloutEnabled,
      autoSyncPaused: meta.autoSyncPaused,
      lastSyncedAt: meta.lastSuccessfulSyncAt,
      pendingCount,
      failedCount,
      conflictCount: openConflicts.length,
      conflicts: openConflicts,
      statusLabel: deriveSyncStateLabel({
        isSynchronizing: s.isSynchronizing,
        conflictCount: openConflicts.length,
        failedCount,
        pendingCount,
        lastSyncedAt: meta.lastSuccessfulSyncAt,
      }),
    }));
  },

  syncNow: async (bypassRolloutGate = false) => {
    const ownerId = useAuthStore.getState().user?.id ?? get().ownerId;
    if (!ownerId || !get().online) return;

    set({ isSynchronizing: true, statusLabel: 'synchronizing' });
    const res = await runBidirectionalSync(ownerId, { bypassRolloutGate });
    set({ isSynchronizing: false });

    await get().refreshIndicators(ownerId);

    set((s) => ({
      lastFailedSyncAt:
        res.error || res.failedCount > 0
          ? new Date().toISOString()
          : s.lastFailedSyncAt,
      lastPulledCount: res.ran ? res.pulledCount : s.lastPulledCount,
      activity: pushActivity(
        s.activity,
        res.ran ? 'Sync Completed' : 'Sync Skipped',
        res.ran
          ? `Pushed ${res.pushedCount}, pulled ${res.pulledCount}, conflicts ${res.conflictsDetected}, failed ${res.failedCount}`
          : (res.skippedReason ?? 'Skipped'),
        res.error || res.failedCount > 0
          ? 'error'
          : res.conflictsDetected > 0
            ? 'warn'
            : 'ok',
      ),
    }));
  },

  retryFailed: async () => {
    const ownerId = useAuthStore.getState().user?.id ?? get().ownerId;
    if (!ownerId) return;
    await resetFailedQueueItems(ownerId);
    await get().syncNow();
  },

  toggleAutoSync: async () => {
    const ownerId = useAuthStore.getState().user?.id ?? get().ownerId;
    if (!ownerId) return;
    const meta = await loadSyncMetadata(ownerId);
    meta.autoSyncPaused = !meta.autoSyncPaused;
    await saveSyncMetadata(meta);
    set({ autoSyncPaused: meta.autoSyncPaused });
  },

  setOnline: (online) => {
    const wasOffline = !get().online;
    set({ online });
    if (online && wasOffline && !get().autoSyncPaused) {
      void get().syncNow();
    }
  },

  setRolloutEnabled: async (enabled) => {
    await setCloudSyncRolloutEnabled(enabled);
    set({ rolloutEnabled: enabled });
  },

  resolveConflict: async (conflictId, choice, manualPayload) => {
    const ownerId = useAuthStore.getState().user?.id ?? get().ownerId;
    if (!ownerId) return;
    await resolveConflictChoice(ownerId, conflictId, choice, manualPayload);
    await get().refreshIndicators(ownerId);
    if (choice !== 'keep_remote' && get().online && !get().autoSyncPaused) {
      void get().syncNow();
    }
  },

  onAccountChanged: async (nextOwnerId) => {
    const prev = get().ownerId;
    if (prev && prev !== nextOwnerId) {
      await clearSensitiveAccountCaches();
      set({ activity: [] });
    }
    await get().refreshIndicators(nextOwnerId);
  },
}));

export function scheduleDebouncedSync(): void {
  const st = useSyncStore.getState();
  if (!st.ownerId || !st.online || st.autoSyncPaused || !st.rolloutEnabled) {
    return;
  }
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    void useSyncStore.getState().syncNow();
  }, SYNC_DEBOUNCE_MS);
}

registerMutationListener((event) => {
  void trackLocalMutation(event).then((queued) => {
    if (queued) {
      void useSyncStore.getState().refreshIndicators();
      scheduleDebouncedSync();
    }
  });
});
