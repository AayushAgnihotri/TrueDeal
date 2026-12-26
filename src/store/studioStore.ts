import { create } from 'zustand';
import {
  DecisionCategory,
  DecisionWorkspace,
  DEFAULT_STUDIO_CRITERIA,
  StudioAlternative,
  StudioFollowUp,
} from '@/src/engine/decisionStudio';
import { emitDomainMutation } from '@/src/services/sync/mutationBus';
import {
  loadStudioWorkspaces,
  saveStudioWorkspaces,
  STUDIO_SCHEMA_VERSION,
} from '@/src/services/studioStorage';

function generateStudioId(): string {
  return `ds-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createBlankAlternative(
  name: string,
  index = 1,
): StudioAlternative {
  return {
    id: `alt-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    name,
    pros: [],
    cons: [],
    notes: '',
  };
}

export function buildDefaultWorkspace(
  title = 'Untitled Decision',
  category: DecisionCategory = 'career',
): DecisionWorkspace {
  const now = new Date().toISOString();
  return {
    id: generateStudioId(),
    schemaVersion: STUDIO_SCHEMA_VERSION,
    title,
    category,
    description: '',
    objective: '',
    horizonMonths: 24,
    criteria: DEFAULT_STUDIO_CRITERIA.map((c) => ({ ...c })),
    alternatives: [
      createBlankAlternative('Option A', 1),
      createBlankAlternative('Option B', 2),
    ],
    scenarios: {
      best: { costMultiplier: 0.85, benefitMultiplier: 1.15, timeMultiplier: 0.9 },
      expected: { costMultiplier: 1, benefitMultiplier: 1, timeMultiplier: 1 },
      worst: { costMultiplier: 1.25, benefitMultiplier: 0.8, timeMultiplier: 1.15 },
    },
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
}

interface StudioState {
  workspaces: DecisionWorkspace[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  createWorkspace: (
    title?: string,
    category?: DecisionCategory,
  ) => DecisionWorkspace;
  upsertWorkspace: (workspace: DecisionWorkspace) => void;
  duplicateWorkspace: (id: string) => DecisionWorkspace | null;
  toggleArchiveWorkspace: (id: string) => void;
  updateStudioFollowUp: (id: string, followUp: StudioFollowUp) => void;
  deleteWorkspace: (id: string) => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  workspaces: [],
  hydrated: false,
  hydrate: async () => {
    const workspaces = await loadStudioWorkspaces();
    set({ workspaces, hydrated: true });
  },
  createWorkspace: (title, category) => {
    const ws = buildDefaultWorkspace(title, category);
    const next = [ws, ...get().workspaces];
    set({ workspaces: next });
    void saveStudioWorkspaces(next);
    emitDomainMutation({
      recordKind: 'studio',
      localId: ws.id,
      title: ws.title,
      operation: 'CREATE',
      payload: ws,
    });
    return ws;
  },
  upsertWorkspace: (workspace) => {
    const now = new Date().toISOString();
    const updated = { ...workspace, updatedAt: now };
    const exists = get().workspaces.some((w) => w.id === updated.id);
    const next = exists
      ? get().workspaces.map((w) => (w.id === updated.id ? updated : w))
      : [updated, ...get().workspaces];
    set({ workspaces: next });
    void saveStudioWorkspaces(next);
    emitDomainMutation({
      recordKind: 'studio',
      localId: updated.id,
      title: updated.title,
      operation: exists ? 'UPDATE' : 'CREATE',
      payload: updated,
      archived: Boolean(updated.archived),
    });
  },
  duplicateWorkspace: (id) => {
    const found = get().workspaces.find((w) => w.id === id);
    if (!found) return null;
    const now = new Date().toISOString();
    const copy: DecisionWorkspace = {
      ...found,
      id: generateStudioId(),
      title: `${found.title} (Copy)`,
      archived: false,
      followUp: undefined,
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...get().workspaces];
    set({ workspaces: next });
    void saveStudioWorkspaces(next);
    emitDomainMutation({
      recordKind: 'studio',
      localId: copy.id,
      title: copy.title,
      operation: 'CREATE',
      payload: copy,
    });
    return copy;
  },
  toggleArchiveWorkspace: (id) => {
    const now = new Date().toISOString();
    const next = get().workspaces.map((w) =>
      w.id === id ? { ...w, archived: !w.archived, updatedAt: now } : w,
    );
    set({ workspaces: next });
    void saveStudioWorkspaces(next);
    const changed = next.find((w) => w.id === id);
    if (changed) {
      emitDomainMutation({
        recordKind: 'studio',
        localId: changed.id,
        title: changed.title,
        operation: changed.archived ? 'ARCHIVE' : 'RESTORE',
        payload: changed,
        archived: Boolean(changed.archived),
      });
    }
  },
  updateStudioFollowUp: (id, followUp) => {
    const now = new Date().toISOString();
    const next = get().workspaces.map((w) =>
      w.id === id
        ? { ...w, updatedAt: now, followUp: { ...followUp, updatedAt: now } }
        : w,
    );
    set({ workspaces: next });
    void saveStudioWorkspaces(next);
    const changed = next.find((w) => w.id === id);
    if (changed) {
      emitDomainMutation({
        recordKind: 'studio',
        localId: changed.id,
        title: changed.title,
        operation: 'UPDATE',
        payload: changed,
      });
    }
  },
  deleteWorkspace: (id) => {
    const found = get().workspaces.find((w) => w.id === id);
    const next = get().workspaces.filter((w) => w.id !== id);
    set({ workspaces: next });
    void saveStudioWorkspaces(next);
    if (found) {
      emitDomainMutation({
        recordKind: 'studio',
        localId: found.id,
        title: found.title,
        operation: 'DELETE',
        payload: found,
      });
    }
  },
}));
