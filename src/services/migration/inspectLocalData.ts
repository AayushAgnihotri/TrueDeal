import AsyncStorage from '@react-native-async-storage/async-storage';
import { decisionWorkspaceSchema } from '@/src/engine/decisionStudio';
import { twinSimulationSchema } from '@/src/engine/decisionTwin';
import { personalContextSchema } from '@/src/engine/integration';
import { lifeMapWorkspaceSchema } from '@/src/engine/lifeMap';
import { radarStateSnapshotSchema } from '@/src/engine/opportunityRadar';
import {
  CONTEXT_STORAGE_KEY,
  migratePersonalContext,
} from '@/src/services/personalContextStorage';
import {
  LIFEMAP_STORAGE_KEY,
  migrateLifeMapWorkspace,
} from '@/src/services/lifeMapStorage';
import {
  migrateRadarState,
  RADAR_STORAGE_KEY,
} from '@/src/services/radarStorage';
import {
  HISTORY_STORAGE_KEY,
  HistoryItem,
  migrateHistoryItem,
} from '@/src/services/storage';
import { STUDIO_STORAGE_KEY } from '@/src/services/studioStorage';
import {
  migrateTwinSimulation,
  TWIN_STORAGE_KEY,
} from '@/src/services/twinStorage';
import {
  CloudRecordLinkInput,
  CloudRevisionInput,
  CloudUserRecordInput,
  LocalMigrationSnapshot,
  MigrationPreviewSummary,
} from './types';

async function readJsonArray(
  key: string,
  malformedDetails: string[],
): Promise<unknown[]> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      malformedDetails.push(`${key}: expected array`);
      return [];
    }
    return parsed;
  } catch {
    malformedDetails.push(`${key}: invalid JSON`);
    return [];
  }
}

export async function inspectLocalTrueDealData(): Promise<LocalMigrationSnapshot> {
  const malformedDetails: string[] = [];
  const duplicateIds: string[] = [];
  const seenIds = new Set<string>();

  const trackId = (kind: string, id: string) => {
    const composite = `${kind}:${id}`;
    if (seenIds.has(composite)) {
      duplicateIds.push(composite);
    } else {
      seenIds.add(composite);
    }
  };

  // 1. History (truedeal.history.v1)
  const rawHistory = await readJsonArray(HISTORY_STORAGE_KEY, malformedDetails);
  const history: HistoryItem[] = [];
  for (const item of rawHistory) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as HistoryItem).id === 'string' &&
      typeof (item as HistoryItem).templateId === 'string'
    ) {
      const migrated = migrateHistoryItem(item as HistoryItem);
      trackId('history', migrated.id);
      history.push(migrated);
    } else {
      malformedDetails.push('history: malformed entry skipped');
    }
  }

  // 2. Decision Studio (truedeal.studio.v1)
  const rawStudios = await readJsonArray(STUDIO_STORAGE_KEY, malformedDetails);
  const studios = [];
  for (const item of rawStudios) {
    const res = decisionWorkspaceSchema.safeParse(item);
    if (res.success) {
      trackId('studio', res.data.id);
      studios.push(res.data);
    } else {
      malformedDetails.push('studio: malformed workspace skipped');
    }
  }

  // 3. Decision Twin (truedeal.twin.v1)
  const rawTwins = await readJsonArray(TWIN_STORAGE_KEY, malformedDetails);
  const twins = [];
  for (const item of rawTwins) {
    const res = twinSimulationSchema.safeParse(item);
    if (res.success) {
      const migrated = migrateTwinSimulation(res.data);
      trackId('twin', migrated.id);
      twins.push(migrated);
    } else {
      malformedDetails.push('twin: malformed simulation skipped');
    }
  }

  // 4. LifeMap (truedeal.lifemap.v1)
  const rawLifeMaps = await readJsonArray(LIFEMAP_STORAGE_KEY, malformedDetails);
  const lifeMaps = [];
  for (const item of rawLifeMaps) {
    const res = lifeMapWorkspaceSchema.safeParse(item);
    if (res.success) {
      const migrated = migrateLifeMapWorkspace(res.data);
      trackId('lifemap', migrated.id);
      lifeMaps.push(migrated);
    } else {
      malformedDetails.push('lifemap: malformed portfolio skipped');
    }
  }

  // 5. Opportunity Radar (truedeal.radar.v1)
  let radar = null;
  const rawRadar = await AsyncStorage.getItem(RADAR_STORAGE_KEY);
  if (rawRadar) {
    try {
      const parsed: unknown = JSON.parse(rawRadar);
      const res = radarStateSnapshotSchema.safeParse(parsed);
      if (res.success) {
        const migrated = migrateRadarState(res.data);
        const hasRadarContent =
          migrated.watchlists.length > 0 ||
          migrated.recurringExpenses.length > 0 ||
          migrated.monitoredDecisions.length > 0 ||
          migrated.opportunities.length > 0;
        if (hasRadarContent) {
          radar = migrated;
        }
      } else {
        malformedDetails.push('radar: malformed state skipped');
      }
    } catch {
      malformedDetails.push('radar: invalid JSON');
    }
  }

  // 6. Personal Context (truedeal.context.v1)
  let personalContext = null;
  const rawContext = await AsyncStorage.getItem(CONTEXT_STORAGE_KEY);
  if (rawContext) {
    try {
      const parsed: unknown = JSON.parse(rawContext);
      const res = personalContextSchema.safeParse(parsed);
      if (res.success) {
        const migrated = migratePersonalContext(res.data);
        const hasAnyField =
          migrated.monthlyIncome !== undefined ||
          migrated.fixedMonthlyExpenses !== undefined ||
          migrated.variableMonthlyExpenses !== undefined ||
          migrated.currentSavings !== undefined ||
          migrated.outstandingDebt !== undefined ||
          Object.keys(migrated.assumptions).length > 0;
        if (hasAnyField) {
          personalContext = migrated;
        }
      } else {
        malformedDetails.push('context: malformed personal context skipped');
      }
    } catch {
      malformedDetails.push('context: invalid JSON');
    }
  }

  // Build normalized user_records, record_links, and assumption_revisions
  const userRecords: CloudUserRecordInput[] = [];
  const recordLinks: CloudRecordLinkInput[] = [];
  const revisions: CloudRevisionInput[] = [];

  for (const h of history) {
    userRecords.push({
      local_id: h.id,
      record_kind: 'history',
      title: h.title,
      schema_version: h.schemaVersion ?? 1,
      payload: h,
      archived: false,
      created_at: h.createdAt,
      updated_at: h.updatedAt,
    });
  }

  for (const s of studios) {
    userRecords.push({
      local_id: s.id,
      record_kind: 'studio',
      title: s.title,
      schema_version: s.schemaVersion,
      payload: s,
      archived: Boolean(s.archived),
      created_at: s.createdAt,
      updated_at: s.updatedAt,
    });
    for (const rev of s.revisions ?? []) {
      revisions.push({
        record_kind: 'studio',
        record_local_id: s.id,
        revision: rev.revision,
        assumption_key: 'approved_update',
        previous_value: rev.previousMetric,
        new_value: rev.newMetric ?? 0,
        reason: rev.reason,
        source_type: 'user_entered',
        created_at: rev.savedAt,
      });
    }
  }

  for (const t of twins) {
    userRecords.push({
      local_id: t.id,
      record_kind: 'twin',
      title: t.title,
      schema_version: t.schemaVersion,
      payload: t,
      archived: false,
      created_at: t.createdAt,
      updated_at: t.updatedAt,
    });
    if (t.studioWorkspaceId) {
      recordLinks.push({
        source_kind: 'twin',
        source_local_id: t.id,
        target_kind: 'studio',
        target_local_id: t.studioWorkspaceId,
        relationship: 'simulates',
      });
    }
  }

  for (const lm of lifeMaps) {
    userRecords.push({
      local_id: lm.id,
      record_kind: 'lifemap',
      title: lm.title,
      schema_version: lm.schemaVersion,
      payload: lm,
      archived: false,
      created_at: lm.createdAt,
      updated_at: lm.updatedAt,
    });
    for (const entry of lm.entries) {
      recordLinks.push({
        source_kind: 'lifemap',
        source_local_id: lm.id,
        target_kind: entry.sourceKind,
        target_local_id: entry.sourceId,
        relationship: `includes_${entry.status}`,
      });
    }
  }

  if (radar) {
    const now = new Date().toISOString();
    userRecords.push({
      local_id: 'radar-state',
      record_kind: 'radar',
      title: 'Opportunity Radar',
      schema_version: radar.schemaVersion,
      payload: radar,
      archived: false,
      created_at: now,
      updated_at: now,
    });
    for (const mon of radar.monitoredDecisions) {
      recordLinks.push({
        source_kind: 'radar',
        source_local_id: 'radar-state',
        target_kind: mon.sourceKind,
        target_local_id: mon.sourceId,
        relationship: 'monitors',
      });
    }
  }

  if (personalContext) {
    for (const [key, asm] of Object.entries(personalContext.assumptions)) {
      revisions.push({
        record_kind: 'context',
        record_local_id: 'personal-context',
        revision: asm.revision,
        assumption_key: key,
        previous_value: null,
        new_value: asm.value,
        reason: asm.source,
        source_type: asm.sourceType,
        created_at: asm.updatedAt,
      });
    }
  }

  return {
    history,
    studios,
    twins,
    lifeMaps,
    radar,
    personalContext,
    userRecords,
    recordLinks,
    revisions,
    malformedCount: malformedDetails.length,
    malformedDetails,
    duplicateIds,
  };
}

export function buildMigrationPreview(
  snapshot: LocalMigrationSnapshot,
): MigrationPreviewSummary {
  const radarItems = snapshot.radar
    ? snapshot.radar.watchlists.length +
      snapshot.radar.recurringExpenses.length +
      snapshot.radar.monitoredDecisions.length +
      snapshot.radar.opportunities.length
    : 0;

  const outcomesCount =
    snapshot.history.filter((h) => h.followUp && h.followUp.status !== 'pending')
      .length +
    snapshot.studios.filter((s) => s.followUp && s.followUp.status !== 'pending')
      .length;

  const payloadJson = JSON.stringify({
    userRecords: snapshot.userRecords,
    recordLinks: snapshot.recordLinks,
    revisions: snapshot.revisions,
    personalContext: snapshot.personalContext,
  });

  return {
    totalRecords:
      snapshot.userRecords.length + (snapshot.personalContext ? 1 : 0),
    countsByModule: {
      history: snapshot.history.length,
      studio: snapshot.studios.length,
      twin: snapshot.twins.length,
      lifemap: snapshot.lifeMaps.length,
      radarItems,
    },
    hasPersonalContext: Boolean(snapshot.personalContext),
    linkedRelationshipsCount: snapshot.recordLinks.length,
    revisionsAndOutcomesCount: snapshot.revisions.length + outcomesCount,
    malformedCount: snapshot.malformedCount,
    malformedDetails: snapshot.malformedDetails,
    duplicateIds: snapshot.duplicateIds,
    approximateBytes: payloadJson.length,
  };
}
