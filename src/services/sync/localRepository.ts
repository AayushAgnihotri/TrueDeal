import AsyncStorage from '@react-native-async-storage/async-storage';
import { DecisionWorkspace } from '@/src/engine/decisionStudio';
import { TwinSimulation } from '@/src/engine/decisionTwin';
import {
  buildEmptyPersonalContext,
  PersonalContext,
} from '@/src/engine/integration';
import { LifeMapWorkspace } from '@/src/engine/lifeMap';
import { RadarStateSnapshot } from '@/src/engine/opportunityRadar';
import {
  LIFEMAP_STORAGE_KEY,
  saveLifeMapWorkspaces,
} from '@/src/services/lifeMapStorage';
import {
  CONTEXT_STORAGE_KEY,
  savePersonalContext,
} from '@/src/services/personalContextStorage';
import {
  buildDefaultRadarState,
  RADAR_STORAGE_KEY,
  saveRadarState,
} from '@/src/services/radarStorage';
import {
  HISTORY_STORAGE_KEY,
  HistoryItem,
  saveHistory,
} from '@/src/services/storage';
import {
  saveStudioWorkspaces,
  STUDIO_STORAGE_KEY,
} from '@/src/services/studioStorage';
import {
  saveTwinSimulations,
  TWIN_STORAGE_KEY,
} from '@/src/services/twinStorage';
import { useHistoryStore } from '@/src/store/historyStore';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { SyncRecordKind } from './types';

/**
 * Applies a downloaded remote record or tombstone directly to local persistence
 * and Zustand state without generating outbound sync mutations.
 */
export async function applyRemoteRecordToLocal(
  recordKind: SyncRecordKind,
  localId: string,
  payload: unknown,
  isDeleted: boolean,
): Promise<void> {
  if (recordKind === 'context') {
    const nextCtx = isDeleted
      ? buildEmptyPersonalContext('USD')
      : (payload as PersonalContext);
    await savePersonalContext(nextCtx);
    usePersonalContextStore.setState({ context: nextCtx });
    return;
  }

  if (recordKind === 'history') {
    const current = useHistoryStore.getState().items;
    const next = isDeleted
      ? current.filter((x) => x.id !== localId)
      : upsertById(current, payload as HistoryItem);
    await saveHistory(next);
    useHistoryStore.setState({ items: next });
    return;
  }

  if (recordKind === 'studio') {
    const current = useStudioStore.getState().workspaces;
    const next = isDeleted
      ? current.filter((x) => x.id !== localId)
      : upsertById(current, payload as DecisionWorkspace);
    await saveStudioWorkspaces(next);
    useStudioStore.setState({ workspaces: next });
    return;
  }

  if (recordKind === 'twin') {
    const current = useTwinStore.getState().simulations;
    const next = isDeleted
      ? current.filter((x) => x.id !== localId)
      : upsertById(current, payload as TwinSimulation);
    await saveTwinSimulations(next);
    useTwinStore.setState({ simulations: next });
    return;
  }

  if (recordKind === 'lifemap') {
    const current = useLifeMapStore.getState().lifeMaps;
    const next = isDeleted
      ? current.filter((x) => x.id !== localId)
      : upsertById(current, payload as LifeMapWorkspace);
    await saveLifeMapWorkspaces(next);
    useLifeMapStore.setState({ lifeMaps: next });
    return;
  }

  if (recordKind === 'radar') {
    const nextRadar = isDeleted
      ? buildDefaultRadarState()
      : (payload as RadarStateSnapshot);
    await saveRadarState(nextRadar);
    useRadarStore.setState({ ...nextRadar });
  }
}

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const exists = list.some((x) => x.id === item.id);
  return exists
    ? list.map((x) => (x.id === item.id ? item : x))
    : [item, ...list];
}

/**
 * Clears in-memory domain caches and active local working keys when switching accounts
 * so Account A's records never leak into Account B.
 */
export async function clearSensitiveAccountCaches(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(HISTORY_STORAGE_KEY),
    AsyncStorage.removeItem(STUDIO_STORAGE_KEY),
    AsyncStorage.removeItem(TWIN_STORAGE_KEY),
    AsyncStorage.removeItem(LIFEMAP_STORAGE_KEY),
    AsyncStorage.removeItem(RADAR_STORAGE_KEY),
    AsyncStorage.removeItem(CONTEXT_STORAGE_KEY),
  ]);

  useHistoryStore.setState({ items: [] });
  useStudioStore.setState({ workspaces: [] });
  useTwinStore.setState({ simulations: [] });
  useLifeMapStore.setState({ lifeMaps: [] });
  useRadarStore.setState({ ...buildDefaultRadarState() });
  usePersonalContextStore.setState({
    context: buildEmptyPersonalContext('USD'),
  });
}
