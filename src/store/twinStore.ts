import { create } from 'zustand';
import { DecisionWorkspace } from '@/src/engine/decisionStudio';
import {
  contextToTwinBaseline,
  PersonalContext,
} from '@/src/engine/integration';
import {
  DEFAULT_STRESS_CONFIG,
  ILLUSTRATIVE_BASELINE,
  LifeEvent,
  TwinBaseline,
  TwinHorizonYears,
  TwinSimulation,
} from '@/src/engine/decisionTwin';
import { emitDomainMutation } from '@/src/services/sync/mutationBus';
import {
  loadTwinSimulations,
  saveTwinSimulations,
  TWIN_SCHEMA_VERSION,
} from '@/src/services/twinStorage';

function generateTwinId(): string {
  return `twin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function buildStandaloneTwin(
  title = 'Future Cash-Flow Simulation',
  horizonYears: TwinHorizonYears = 3,
  useIllustrativeBaseline = false,
): TwinSimulation {
  const now = new Date().toISOString();
  return {
    id: generateTwinId(),
    schemaVersion: TWIN_SCHEMA_VERSION,
    title,
    horizonYears,
    granularity: 'monthly',
    baseline: useIllustrativeBaseline ? { ...ILLUSTRATIVE_BASELINE } : {},
    alternatives: [
      { id: 'alt-a', name: 'Current Path' },
      { id: 'alt-b', name: 'Alternative Path' },
    ],
    events: [],
    stress: { ...DEFAULT_STRESS_CONFIG },
    createdAt: now,
    updatedAt: now,
  };
}

export function buildTwinFromStudio(
  workspace: DecisionWorkspace,
  personalContext?: PersonalContext,
): TwinSimulation {
  const now = new Date().toISOString();
  const horizonYears: TwinHorizonYears =
    workspace.horizonMonths <= 12
      ? 1
      : workspace.horizonMonths <= 36
        ? 3
        : workspace.horizonMonths <= 60
          ? 5
          : 10;

  return {
    id: generateTwinId(),
    schemaVersion: TWIN_SCHEMA_VERSION,
    title: `${workspace.title} — Twin`,
    studioWorkspaceId: workspace.id,
    baselineSyncedAt: personalContext ? personalContext.updatedAt : undefined,
    horizonYears,
    granularity: 'monthly',
    baseline: personalContext ? contextToTwinBaseline(personalContext) : {},
    alternatives: workspace.alternatives.map((a) => ({
      id: a.id,
      name: a.name,
      initialCost: a.initialCost,
      recurringMonthlyCost: a.recurringMonthlyCost,
      expectedMonthlyBenefit: a.expectedMonthlyBenefit,
      isAssetPurchase:
        workspace.category === 'housing' || workspace.category === 'vehicle',
    })),
    events: [],
    stress: { ...DEFAULT_STRESS_CONFIG },
    createdAt: now,
    updatedAt: now,
  };
}

interface TwinState {
  simulations: TwinSimulation[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  createStandalone: (
    title?: string,
    horizonYears?: TwinHorizonYears,
    useIllustrativeBaseline?: boolean,
  ) => TwinSimulation;
  createOrOpenFromStudio: (
    workspace: DecisionWorkspace,
    personalContext?: PersonalContext,
  ) => TwinSimulation;
  upsertSimulation: (sim: TwinSimulation) => void;
  duplicateSimulation: (id: string) => TwinSimulation | null;
  deleteSimulation: (id: string) => void;
  addEvent: (simId: string, event: Omit<LifeEvent, 'id'>) => LifeEvent | null;
  updateEvent: (simId: string, event: LifeEvent) => void;
  duplicateEvent: (simId: string, eventId: string) => void;
  removeEvent: (simId: string, eventId: string) => void;
  updateBaseline: (simId: string, baseline: TwinBaseline) => void;
}

export const useTwinStore = create<TwinState>((set, get) => ({
  simulations: [],
  hydrated: false,
  hydrate: async () => {
    const simulations = await loadTwinSimulations();
    set({ simulations, hydrated: true });
  },
  createStandalone: (title, horizonYears, useIllustrative) => {
    const sim = buildStandaloneTwin(title, horizonYears, useIllustrative);
    const next = [sim, ...get().simulations];
    set({ simulations: next });
    void saveTwinSimulations(next);
    emitDomainMutation({
      recordKind: 'twin',
      localId: sim.id,
      title: sim.title,
      operation: 'CREATE',
      payload: sim,
    });
    return sim;
  },
  createOrOpenFromStudio: (workspace, personalContext) => {
    const existing = get().simulations.find(
      (s) => s.studioWorkspaceId === workspace.id,
    );
    if (existing) return existing;
    const sim = buildTwinFromStudio(workspace, personalContext);
    const next = [sim, ...get().simulations];
    set({ simulations: next });
    void saveTwinSimulations(next);
    emitDomainMutation({
      recordKind: 'twin',
      localId: sim.id,
      title: sim.title,
      operation: 'CREATE',
      payload: sim,
    });
    return sim;
  },
  upsertSimulation: (sim) => {
    const now = new Date().toISOString();
    const updated = { ...sim, updatedAt: now };
    const exists = get().simulations.some((s) => s.id === updated.id);
    const next = exists
      ? get().simulations.map((s) => (s.id === updated.id ? updated : s))
      : [updated, ...get().simulations];
    set({ simulations: next });
    void saveTwinSimulations(next);
    emitDomainMutation({
      recordKind: 'twin',
      localId: updated.id,
      title: updated.title,
      operation: exists ? 'UPDATE' : 'CREATE',
      payload: updated,
    });
  },
  duplicateSimulation: (id) => {
    const found = get().simulations.find((s) => s.id === id);
    if (!found) return null;
    const now = new Date().toISOString();
    const copy: TwinSimulation = {
      ...found,
      id: generateTwinId(),
      title: `${found.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...get().simulations];
    set({ simulations: next });
    void saveTwinSimulations(next);
    emitDomainMutation({
      recordKind: 'twin',
      localId: copy.id,
      title: copy.title,
      operation: 'CREATE',
      payload: copy,
    });
    return copy;
  },
  deleteSimulation: (id) => {
    const found = get().simulations.find((s) => s.id === id);
    const next = get().simulations.filter((s) => s.id !== id);
    set({ simulations: next });
    void saveTwinSimulations(next);
    if (found) {
      emitDomainMutation({
        recordKind: 'twin',
        localId: found.id,
        title: found.title,
        operation: 'DELETE',
        payload: found,
      });
    }
  },
  addEvent: (simId, event) => {
    const found = get().simulations.find((s) => s.id === simId);
    if (!found) return null;
    const created: LifeEvent = {
      ...event,
      id: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    };
    get().upsertSimulation({
      ...found,
      events: [...found.events, created],
    });
    return created;
  },
  updateEvent: (simId, event) => {
    const found = get().simulations.find((s) => s.id === simId);
    if (!found) return;
    get().upsertSimulation({
      ...found,
      events: found.events.map((e) => (e.id === event.id ? event : e)),
    });
  },
  duplicateEvent: (simId, eventId) => {
    const found = get().simulations.find((s) => s.id === simId);
    const ev = found?.events.find((e) => e.id === eventId);
    if (!found || !ev) return;
    const copy: LifeEvent = {
      ...ev,
      id: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${ev.name} (Copy)`,
    };
    get().upsertSimulation({
      ...found,
      events: [...found.events, copy],
    });
  },
  removeEvent: (simId, eventId) => {
    const found = get().simulations.find((s) => s.id === simId);
    if (!found) return;
    get().upsertSimulation({
      ...found,
      events: found.events.filter((e) => e.id !== eventId),
    });
  },
  updateBaseline: (simId, baseline) => {
    const found = get().simulations.find((s) => s.id === simId);
    if (!found) return;
    get().upsertSimulation({ ...found, baseline });
  },
}));
