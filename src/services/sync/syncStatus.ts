import {
  ConflictResolutionChoice,
  SyncActivityEntry,
  SyncConflict,
  SyncStateLabel,
} from './types';

export function deriveSyncStateLabel(params: {
  isSynchronizing: boolean;
  conflictCount: number;
  failedCount: number;
  pendingCount: number;
  lastSyncedAt: string | null;
}): SyncStateLabel {
  if (params.isSynchronizing) return 'synchronizing';
  if (params.conflictCount > 0) return 'conflict_detected';
  if (params.failedCount > 0) return 'sync_failed';
  if (params.pendingCount > 0) return 'pending_upload';
  if (params.lastSyncedAt) return 'synced';
  return 'saved_locally';
}

export interface SyncStoreState {
  ownerId: string | null;
  online: boolean;
  rolloutEnabled: boolean;
  autoSyncPaused: boolean;
  isSynchronizing: boolean;
  statusLabel: SyncStateLabel;
  lastSyncedAt: string | null;
  lastFailedSyncAt: string | null;
  lastPulledCount: number;
  pendingCount: number;
  failedCount: number;
  conflictCount: number;
  conflicts: SyncConflict[];
  activity: SyncActivityEntry[];
  refreshIndicators: (ownerId?: string | null) => Promise<void>;
  syncNow: (bypassRolloutGate?: boolean) => Promise<void>;
  retryFailed: () => Promise<void>;
  toggleAutoSync: () => Promise<void>;
  setOnline: (online: boolean) => void;
  setRolloutEnabled: (enabled: boolean) => Promise<void>;
  resolveConflict: (
    conflictId: string,
    choice: ConflictResolutionChoice,
    manualPayload?: unknown,
  ) => Promise<void>;
  onAccountChanged: (nextOwnerId: string | null) => Promise<void>;
}
