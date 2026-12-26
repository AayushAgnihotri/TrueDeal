import { DecisionWorkspace } from '@/src/engine/decisionStudio';
import { TwinSimulation } from '@/src/engine/decisionTwin';
import { PersonalContext } from '@/src/engine/integration';
import { LifeMapWorkspace } from '@/src/engine/lifeMap';
import { RadarStateSnapshot } from '@/src/engine/opportunityRadar';
import { HistoryItem } from '@/src/services/storage';

export type CloudRecordKind =
  | 'history'
  | 'studio'
  | 'twin'
  | 'lifemap'
  | 'radar';

export interface CloudUserRecordInput {
  local_id: string;
  record_kind: CloudRecordKind;
  title: string;
  schema_version: number;
  payload: unknown;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface CloudRecordLinkInput {
  source_kind: 'studio' | 'twin' | 'lifemap' | 'radar' | 'recurring';
  source_local_id: string;
  target_kind: 'studio' | 'twin' | 'lifemap' | 'radar' | 'recurring';
  target_local_id: string;
  relationship: string;
}

export interface CloudRevisionInput {
  record_kind: 'studio' | 'twin' | 'lifemap' | 'radar' | 'context';
  record_local_id: string;
  revision: number;
  assumption_key: string;
  previous_value: unknown;
  new_value: unknown;
  reason: string;
  source_type:
    | 'user_entered'
    | 'verified_observation'
    | 'imported'
    | 'calculated';
  created_at: string;
}

export interface LocalMigrationSnapshot {
  history: HistoryItem[];
  studios: DecisionWorkspace[];
  twins: TwinSimulation[];
  lifeMaps: LifeMapWorkspace[];
  radar: RadarStateSnapshot | null;
  personalContext: PersonalContext | null;
  userRecords: CloudUserRecordInput[];
  recordLinks: CloudRecordLinkInput[];
  revisions: CloudRevisionInput[];
  malformedCount: number;
  malformedDetails: string[];
  duplicateIds: string[];
}

export interface MigrationPreviewSummary {
  totalRecords: number;
  countsByModule: {
    history: number;
    studio: number;
    twin: number;
    lifemap: number;
    radarItems: number;
  };
  hasPersonalContext: boolean;
  linkedRelationshipsCount: number;
  revisionsAndOutcomesCount: number;
  malformedCount: number;
  malformedDetails: string[];
  duplicateIds: string[];
  approximateBytes: number;
}

export interface MigrationBackupBundle {
  app: 'TrueDeal';
  backupVersion: 1;
  exportedAt: string;
  data: {
    history: HistoryItem[];
    studios: DecisionWorkspace[];
    twins: TwinSimulation[];
    lifeMaps: LifeMapWorkspace[];
    radar: RadarStateSnapshot | null;
    personalContext: PersonalContext | null;
    recordLinks: CloudRecordLinkInput[];
    revisions: CloudRevisionInput[];
  };
}

export interface MigrationProgressState {
  userId: string;
  status: 'idle' | 'in_progress' | 'partial' | 'completed';
  completedKeys: string[];
  failedKeys: { key: string; error: string }[];
  totalUnits: number;
  updatedAt: string;
}

export interface MigrationMismatch {
  module: CloudRecordKind | 'personal_context' | 'record_links' | 'assumption_revisions';
  recordId: string;
  reason: string;
}

export interface MigrationVerificationReport {
  verified: boolean;
  personalContextMatched: boolean;
  counts: {
    kind: CloudRecordKind;
    localCount: number;
    cloudCount: number;
    missingIds: string[];
  }[];
  linksLocal: number;
  linksCloud: number;
  revisionsLocal: number;
  revisionsCloud: number;
  mismatches: MigrationMismatch[];
  duplicateIds: string[];
  ownershipErrors: number;
  error?: string;
}
