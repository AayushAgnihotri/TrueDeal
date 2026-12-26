import { create } from 'zustand';
import { ILLUSTRATIVE_BASELINE, TwinHorizonYears } from '@/src/engine/decisionTwin';
import {
  LifeMapDecisionEntry,
  LifeMapWorkspace,
} from '@/src/engine/lifeMap';
import { emitDomainMutation } from '@/src/services/sync/mutationBus';
import {
  LIFEMAP_SCHEMA_VERSION,
  loadLifeMapWorkspaces,
  saveLifeMapWorkspaces,
} from '@/src/services/lifeMapStorage';

function generateLifeMapId(): string {
  return `lm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function buildDefaultLifeMap(
  title = 'Life Portfolio',
  currency = 'USD',
  horizonYears: TwinHorizonYears = 3,
  useDemoBaseline = false,
): LifeMapWorkspace {
  const now = new Date().toISOString();
  return {
    id: generateLifeMapId(),
    schemaVersion: LIFEMAP_SCHEMA_VERSION,
    title,
    horizonYears,
    currency,
    baseline: useDemoBaseline ? { ...ILLUSTRATIVE_BASELINE } : {},
    entries: [],
    scenarios: [],
    createdAt: now,
    updatedAt: now,
  };
}

interface LifeMapState {
  lifeMaps: LifeMapWorkspace[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  createLifeMap: (
    title?: string,
    currency?: string,
    horizonYears?: TwinHorizonYears,
    useDemoBaseline?: boolean,
  ) => LifeMapWorkspace;
  upsertLifeMap: (ws: LifeMapWorkspace) => void;
  renameLifeMap: (id: string, title: string) => void;
  duplicateLifeMap: (id: string) => LifeMapWorkspace | null;
  deleteLifeMap: (id: string) => void;
  addDecisionEntry: (
    lifeMapId: string,
    entry: Omit<LifeMapDecisionEntry, 'id'>,
  ) => LifeMapDecisionEntry | null;
  updateDecisionEntry: (lifeMapId: string, entry: LifeMapDecisionEntry) => void;
  removeDecisionEntry: (lifeMapId: string, entryId: string) => void;
}

export const useLifeMapStore = create<LifeMapState>((set, get) => ({
  lifeMaps: [],
  hydrated: false,
  hydrate: async () => {
    const lifeMaps = await loadLifeMapWorkspaces();
    set({ lifeMaps, hydrated: true });
  },
  createLifeMap: (title, currency, horizonYears, useDemoBaseline) => {
    const ws = buildDefaultLifeMap(
      title,
      currency,
      horizonYears,
      useDemoBaseline,
    );
    const next = [ws, ...get().lifeMaps];
    set({ lifeMaps: next });
    void saveLifeMapWorkspaces(next);
    emitDomainMutation({
      recordKind: 'lifemap',
      localId: ws.id,
      title: ws.title,
      operation: 'CREATE',
      payload: ws,
    });
    return ws;
  },
  upsertLifeMap: (ws) => {
    const now = new Date().toISOString();
    const updated = { ...ws, updatedAt: now };
    const exists = get().lifeMaps.some((m) => m.id === updated.id);
    const next = exists
      ? get().lifeMaps.map((m) => (m.id === updated.id ? updated : m))
      : [updated, ...get().lifeMaps];
    set({ lifeMaps: next });
    void saveLifeMapWorkspaces(next);
    emitDomainMutation({
      recordKind: 'lifemap',
      localId: updated.id,
      title: updated.title,
      operation: exists ? 'UPDATE' : 'CREATE',
      payload: updated,
    });
  },
  renameLifeMap: (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const found = get().lifeMaps.find((m) => m.id === id);
    if (!found) return;
    get().upsertLifeMap({ ...found, title: trimmed });
  },
  duplicateLifeMap: (id) => {
    const found = get().lifeMaps.find((m) => m.id === id);
    if (!found) return null;
    const now = new Date().toISOString();
    const copy: LifeMapWorkspace = {
      ...found,
      id: generateLifeMapId(),
      title: `${found.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...get().lifeMaps];
    set({ lifeMaps: next });
    void saveLifeMapWorkspaces(next);
    emitDomainMutation({
      recordKind: 'lifemap',
      localId: copy.id,
      title: copy.title,
      operation: 'CREATE',
      payload: copy,
    });
    return copy;
  },
  deleteLifeMap: (id) => {
    const found = get().lifeMaps.find((m) => m.id === id);
    const next = get().lifeMaps.filter((m) => m.id !== id);
    set({ lifeMaps: next });
    void saveLifeMapWorkspaces(next);
    if (found) {
      emitDomainMutation({
        recordKind: 'lifemap',
        localId: found.id,
        title: found.title,
        operation: 'DELETE',
        payload: found,
      });
    }
  },
  addDecisionEntry: (lifeMapId, entry) => {
    const found = get().lifeMaps.find((m) => m.id === lifeMapId);
    if (!found) return null;
    const created: LifeMapDecisionEntry = {
      ...entry,
      id: `lme-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    };
    get().upsertLifeMap({
      ...found,
      entries: [...found.entries, created],
    });
    return created;
  },
  updateDecisionEntry: (lifeMapId, entry) => {
    const found = get().lifeMaps.find((m) => m.id === lifeMapId);
    if (!found) return;
    get().upsertLifeMap({
      ...found,
      entries: found.entries.map((e) => (e.id === entry.id ? entry : e)),
    });
  },
  removeDecisionEntry: (lifeMapId, entryId) => {
    const found = get().lifeMaps.find((m) => m.id === lifeMapId);
    if (!found) return;
    get().upsertLifeMap({
      ...found,
      entries: found.entries.filter((e) => e.id !== entryId),
    });
  },
}));
