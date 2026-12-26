export type SyncRecordKind =
  | 'context'
  | 'studio'
  | 'twin'
  | 'lifemap'
  | 'radar'
  | 'history';

export type SyncOperationType =
  | 'CREATE'
  | 'UPDATE'
  | 'ARCHIVE'
  | 'DELETE'
  | 'RESTORE';

export type ChangeOrigin = 'local_user' | 'remote_sync' | 'conflict_resolution';

export type SyncStateLabel =
  | 'saved_locally'
  | 'pending_upload'
  | 'synchronizing'
  | 'synced'
  | 'conflict_detected'
  | 'sync_failed';

export interface QueuedChange {
  opId: string;
  ownerId: string;
  recordKind: SyncRecordKind;
  localId: string;
  title: string;
  operation: SyncOperationType;
  baseRevision: number;
  localRevision: number;
  contentHash: string;
  payloadSnapshot: unknown;
  archived: boolean;
  createdAt: string;
  origin: ChangeOrigin;
  retryCount: number;
  nextRetryAt?: string;
  status: 'pending' | 'in_flight' | 'failed';
  lastError?: string;
}

export interface SyncMetadataEntry {
  recordKind: SyncRecordKind;
  localId: string;
  lastSyncedRevision: number;
  localRevision: number;
  remoteRevision: number;
  contentHash: string;
  deletedAt?: string;
  updatedAt: string;
}

export interface AccountSyncMetadata {
  ownerId: string;
  lastSyncedCursor: string | null;
  lastSuccessfulSyncAt: string | null;
  autoSyncPaused: boolean;
  entries: Record<string, SyncMetadataEntry>;
}

export interface SyncConflict {
  id: string;
  ownerId: string;
  recordKind: SyncRecordKind;
  localId: string;
  title: string;
  baseRevision: number;
  localRevision: number;
  remoteRevision: number;
  localPayload: unknown;
  remotePayload: unknown;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
  changedFieldsLocal: string[];
  changedFieldsRemote: string[];
  status: 'open' | 'resolved_local' | 'resolved_remote' | 'resolved_manual';
  createdAt: string;
  resolvedAt?: string;
}

export type ConflictResolutionChoice =
  | 'keep_local'
  | 'keep_remote'
  | 'manual';

export interface SyncActivityEntry {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
  status: 'ok' | 'warn' | 'error';
}

export interface CloudRecordEnvelope {
  user_id: string;
  local_id: string;
  record_kind: Exclude<SyncRecordKind, 'context'>;
  title: string;
  schema_version: number;
  payload: unknown;
  archived: boolean;
  revision: number;
  content_hash: string;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  server_updated_at: string;
}
