import { create } from 'zustand';
import {
  appendPriceObservation,
  DataConfidence,
  DecisionActuals,
  detectAllOpportunities,
  MonitoredDecisionItem,
  OpportunityStatus,
  RadarDecisionSources,
  RadarNotificationPrefs,
  RadarStateSnapshot,
  RecurringExpenseItem,
  WatchlistItem,
} from '@/src/engine/opportunityRadar';
import { emitDomainMutation } from '@/src/services/sync/mutationBus';
import {
  buildDefaultRadarState,
  loadRadarState,
  parseImportedRadarJson,
  saveRadarState,
} from '@/src/services/radarStorage';

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}

function toSnapshot(state: RadarStoreState): RadarStateSnapshot {
  return {
    schemaVersion: state.schemaVersion,
    watchlists: state.watchlists,
    recurringExpenses: state.recurringExpenses,
    monitoredDecisions: state.monitoredDecisions,
    opportunities: state.opportunities,
    notificationPrefs: state.notificationPrefs,
  };
}

function persistAndNotify(snap: RadarStateSnapshot) {
  void saveRadarState(snap);
  emitDomainMutation({
    recordKind: 'radar',
    localId: 'radar-state',
    title: 'Opportunity Radar',
    operation: 'UPDATE',
    payload: snap,
  });
}

interface RadarStoreState extends RadarStateSnapshot {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addWatchlist: (
    item: Omit<
      WatchlistItem,
      'id' | 'history' | 'paused' | 'createdAt' | 'updatedAt'
    > & { initialObservedPrice?: number },
  ) => WatchlistItem;
  recordWatchlistPrice: (
    id: string,
    price: number,
    sourceLabel: string,
    confidence: DataConfidence,
  ) => void;
  toggleWatchlistPaused: (id: string) => void;
  removeWatchlist: (id: string) => void;
  addRecurringExpense: (
    item: Omit<
      RecurringExpenseItem,
      'id' | 'paused' | 'createdAt' | 'updatedAt'
    >,
  ) => RecurringExpenseItem;
  updateRecurringAmount: (id: string, newAmount: number) => void;
  toggleRecurringPaused: (id: string) => void;
  removeRecurringExpense: (id: string) => void;
  addMonitoredDecision: (
    item: Omit<MonitoredDecisionItem, 'id' | 'paused' | 'lastCheckedAt'>,
  ) => MonitoredDecisionItem;
  updateDecisionActuals: (id: string, actuals: DecisionActuals) => void;
  toggleMonitoredPaused: (id: string) => void;
  removeMonitoredDecision: (id: string) => void;
  updateOpportunityStatus: (id: string, status: OpportunityStatus) => void;
  updateNotificationPrefs: (patch: Partial<RadarNotificationPrefs>) => void;
  refreshOpportunities: (
    sources: RadarDecisionSources,
    locale: string,
  ) => void;
  importRadarJson: (raw: string) => boolean;
}

const initial = buildDefaultRadarState();

export const useRadarStore = create<RadarStoreState>((set, get) => ({
  ...initial,
  hydrated: false,
  hydrate: async () => {
    const loaded = await loadRadarState();
    set({ ...loaded, hydrated: true });
  },
  addWatchlist: (input) => {
    const now = new Date().toISOString();
    let item: WatchlistItem = {
      id: genId('wl'),
      name: input.name,
      url: input.url,
      merchant: input.merchant,
      currency: input.currency,
      targetPrice: input.targetPrice,
      maxPrice: input.maxPrice,
      paused: false,
      history: [],
      createdAt: now,
      updatedAt: now,
    };
    if (input.initialObservedPrice !== undefined) {
      item = appendPriceObservation(
        item,
        input.initialObservedPrice,
        `${input.merchant} (initial user entry)`,
        'user_entered',
        now,
      );
    }
    set((s) => ({ watchlists: [item, ...s.watchlists] }));
    persistAndNotify(toSnapshot(get()));
    return item;
  },
  recordWatchlistPrice: (id, price, sourceLabel, confidence) => {
    set((s) => ({
      watchlists: s.watchlists.map((w) =>
        w.id === id
          ? appendPriceObservation(w, price, sourceLabel, confidence)
          : w,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  toggleWatchlistPaused: (id) => {
    set((s) => ({
      watchlists: s.watchlists.map((w) =>
        w.id === id ? { ...w, paused: !w.paused } : w,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  removeWatchlist: (id) => {
    set((s) => ({ watchlists: s.watchlists.filter((w) => w.id !== id) }));
    persistAndNotify(toSnapshot(get()));
  },
  addRecurringExpense: (input) => {
    const now = new Date().toISOString();
    const item: RecurringExpenseItem = {
      ...input,
      id: genId('rec'),
      paused: false,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ recurringExpenses: [item, ...s.recurringExpenses] }));
    persistAndNotify(toSnapshot(get()));
    return item;
  },
  updateRecurringAmount: (id, newAmount) => {
    const now = new Date().toISOString();
    set((s) => ({
      recurringExpenses: s.recurringExpenses.map((r) =>
        r.id === id
          ? {
              ...r,
              previousAmount: r.amount,
              amount: newAmount,
              updatedAt: now,
            }
          : r,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  toggleRecurringPaused: (id) => {
    set((s) => ({
      recurringExpenses: s.recurringExpenses.map((r) =>
        r.id === id ? { ...r, paused: !r.paused } : r,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  removeRecurringExpense: (id) => {
    set((s) => ({
      recurringExpenses: s.recurringExpenses.filter((r) => r.id !== id),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  addMonitoredDecision: (input) => {
    const now = new Date().toISOString();
    const item: MonitoredDecisionItem = {
      ...input,
      id: genId('mon'),
      paused: false,
      lastCheckedAt: now,
    };
    set((s) => ({
      monitoredDecisions: [item, ...s.monitoredDecisions],
    }));
    persistAndNotify(toSnapshot(get()));
    return item;
  },
  updateDecisionActuals: (id, actuals) => {
    const now = new Date().toISOString();
    set((s) => ({
      monitoredDecisions: s.monitoredDecisions.map((m) =>
        m.id === id
          ? {
              ...m,
              actuals: { ...m.actuals, ...actuals, observedAt: now },
              lastCheckedAt: now,
            }
          : m,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  toggleMonitoredPaused: (id) => {
    set((s) => ({
      monitoredDecisions: s.monitoredDecisions.map((m) =>
        m.id === id ? { ...m, paused: !m.paused } : m,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  removeMonitoredDecision: (id) => {
    set((s) => ({
      monitoredDecisions: s.monitoredDecisions.filter((m) => m.id !== id),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  updateOpportunityStatus: (id, status) => {
    set((s) => ({
      opportunities: s.opportunities.map((o) =>
        o.id === id ? { ...o, status } : o,
      ),
    }));
    persistAndNotify(toSnapshot(get()));
  },
  updateNotificationPrefs: (patch) => {
    set((s) => ({
      notificationPrefs: { ...s.notificationPrefs, ...patch },
    }));
    persistAndNotify(toSnapshot(get()));
  },
  refreshOpportunities: (sources, locale) => {
    const snap = toSnapshot(get());
    const nextOpps = detectAllOpportunities(snap, sources, locale);
    set({ opportunities: nextOpps });
    persistAndNotify(toSnapshot(get()));
  },
  importRadarJson: (raw) => {
    const parsed = parseImportedRadarJson(raw);
    if (!parsed) return false;
    set({ ...parsed });
    void saveRadarState(parsed);
    return true;
  },
}));
