import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  RadarStateSnapshot,
  radarStateSnapshotSchema,
} from '@/src/engine/opportunityRadar';

export const RADAR_STORAGE_KEY = 'truedeal.radar.v1';
export const RADAR_SCHEMA_VERSION = 1;

export function buildDefaultRadarState(): RadarStateSnapshot {
  return {
    schemaVersion: RADAR_SCHEMA_VERSION,
    watchlists: [],
    recurringExpenses: [],
    monitoredDecisions: [],
    opportunities: [],
    notificationPrefs: {
      inAppAlerts: true,
      renewalReminders: true,
      priceTargetAlerts: true,
      driftAlerts: true,
      monitoringPaused: false,
    },
  };
}

export function migrateRadarState(
  state: RadarStateSnapshot,
): RadarStateSnapshot {
  if ((state.schemaVersion ?? 1) >= RADAR_SCHEMA_VERSION) {
    return state;
  }
  return {
    ...state,
    schemaVersion: RADAR_SCHEMA_VERSION,
  };
}

export async function loadRadarState(): Promise<RadarStateSnapshot> {
  try {
    const raw = await AsyncStorage.getItem(RADAR_STORAGE_KEY);
    if (!raw) return buildDefaultRadarState();
    const parsed: unknown = JSON.parse(raw);
    const check = radarStateSnapshotSchema.safeParse(parsed);
    if (check.success) {
      return migrateRadarState(check.data);
    }
    return buildDefaultRadarState();
  } catch {
    return buildDefaultRadarState();
  }
}

export async function saveRadarState(state: RadarStateSnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(RADAR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors silently
  }
}

export function parseImportedRadarJson(raw: string): RadarStateSnapshot | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const check = radarStateSnapshotSchema.safeParse(parsed);
    return check.success ? migrateRadarState(check.data) : null;
  } catch {
    return null;
  }
}
