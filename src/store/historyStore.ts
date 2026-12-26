import { create } from 'zustand';
import { emitDomainMutation } from '@/src/services/sync/mutationBus';
import {
  DecisionFollowUp,
  ENGINE_VERSION,
  HistoryItem,
  loadHistory,
  saveHistory,
} from '@/src/services/storage';
import { DraftCalculation } from './inputsStore';

interface HistoryState {
  items: HistoryItem[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  saveDraftToHistory: (
    draft: DraftCalculation,
    title: string,
    resultSnapshot: HistoryItem['resultSnapshot'],
  ) => HistoryItem;
  renameItem: (id: string, newTitle: string) => void;
  togglePin: (id: string) => void;
  updateFollowUp: (id: string, followUp: DecisionFollowUp) => void;
  duplicateItem: (id: string) => HistoryItem | null;
  deleteItem: (id: string) => void;
  clearAll: () => void;
  importItems: (incoming: HistoryItem[]) => number;
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  items: [],
  hydrated: false,
  hydrate: async () => {
    const items = await loadHistory();
    set({ items, hydrated: true });
  },
  saveDraftToHistory: (draft, title, resultSnapshot) => {
    const now = new Date().toISOString();
    const newItem: HistoryItem = {
      id: generateId(),
      templateId: draft.templateId,
      title: title.trim() || 'Untitled calculation',
      createdAt: now,
      updatedAt: now,
      optionAName: draft.optionAName,
      optionBName: draft.optionBName,
      inputs: {
        a: { ...draft.optionA },
        b: draft.optionB ? { ...draft.optionB } : undefined,
        valueOfTimePerHour: draft.valueOfTimePerHour,
      },
      resultSnapshot,
      engineVersion: ENGINE_VERSION,
    };
    const next = [newItem, ...get().items];
    set({ items: next });
    void saveHistory(next);
    emitDomainMutation({
      recordKind: 'history',
      localId: newItem.id,
      title: newItem.title,
      operation: 'CREATE',
      payload: newItem,
    });
    return newItem;
  },
  renameItem: (id, newTitle) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const next = get().items.map((item) =>
      item.id === id ? { ...item, title: trimmed, updatedAt: now } : item,
    );
    set({ items: next });
    void saveHistory(next);
    const changed = next.find((i) => i.id === id);
    if (changed) {
      emitDomainMutation({
        recordKind: 'history',
        localId: changed.id,
        title: changed.title,
        operation: 'UPDATE',
        payload: changed,
      });
    }
  },
  togglePin: (id) => {
    const next = get().items.map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item,
    );
    set({ items: next });
    void saveHistory(next);
    const changed = next.find((i) => i.id === id);
    if (changed) {
      emitDomainMutation({
        recordKind: 'history',
        localId: changed.id,
        title: changed.title,
        operation: 'UPDATE',
        payload: changed,
      });
    }
  },
  updateFollowUp: (id, followUp) => {
    const now = new Date().toISOString();
    const next = get().items.map((item) =>
      item.id === id
        ? {
            ...item,
            updatedAt: now,
            followUp: { ...followUp, updatedAt: now },
          }
        : item,
    );
    set({ items: next });
    void saveHistory(next);
    const changed = next.find((i) => i.id === id);
    if (changed) {
      emitDomainMutation({
        recordKind: 'history',
        localId: changed.id,
        title: changed.title,
        operation: 'UPDATE',
        payload: changed,
      });
    }
  },
  duplicateItem: (id) => {
    const found = get().items.find((item) => item.id === id);
    if (!found) return null;
    const now = new Date().toISOString();
    const copy: HistoryItem = {
      ...found,
      id: generateId(),
      title: `${found.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...get().items];
    set({ items: next });
    void saveHistory(next);
    emitDomainMutation({
      recordKind: 'history',
      localId: copy.id,
      title: copy.title,
      operation: 'CREATE',
      payload: copy,
    });
    return copy;
  },
  deleteItem: (id) => {
    const found = get().items.find((item) => item.id === id);
    const next = get().items.filter((item) => item.id !== id);
    set({ items: next });
    void saveHistory(next);
    if (found) {
      emitDomainMutation({
        recordKind: 'history',
        localId: found.id,
        title: found.title,
        operation: 'DELETE',
        payload: found,
      });
    }
  },
  clearAll: () => {
    set({ items: [] });
    void saveHistory([]);
  },
  importItems: (incoming) => {
    const existingIds = new Set(get().items.map((i) => i.id));
    const uniqueNew = incoming.filter((i) => !existingIds.has(i.id));
    const next = [...uniqueNew, ...get().items];
    set({ items: next });
    void saveHistory(next);
    return uniqueNew.length;
  },
}));
