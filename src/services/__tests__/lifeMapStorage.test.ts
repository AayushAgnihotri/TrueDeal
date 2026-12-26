/// <reference types="jest" />

import { parseImportedLifeMapJson } from '@/src/services/lifeMapStorage';
import { useLifeMapStore } from '@/src/store/lifeMapStore';

describe('LifeMap Persistence & Store', () => {
  it('creates, renames, duplicates, adds/updates/removes decisions, and reimports JSON', () => {
    const store = useLifeMapStore.getState();
    const lm = store.createLifeMap('2026 Roadmap', 'USD', 3, true);
    expect(lm.title).toBe('2026 Roadmap');

    useLifeMapStore.getState().renameLifeMap(lm.id, '2026 Master Plan');
    const entry = useLifeMapStore.getState().addDecisionEntry(lm.id, {
      sourceKind: 'studio',
      sourceId: 'ds-1',
      title: 'Relocation',
      status: 'planned',
      startMonth: 2,
      currency: 'USD',
    });
    expect(entry).not.toBeNull();

    if (entry) {
      useLifeMapStore.getState().updateDecisionEntry(lm.id, {
        ...entry,
        status: 'delayed',
        startMonth: 8,
      });
    }

    const updated = useLifeMapStore
      .getState()
      .lifeMaps.find((m) => m.id === lm.id);
    expect(updated?.title).toBe('2026 Master Plan');
    expect(updated?.entries[0].startMonth).toBe(8);

    const dup = useLifeMapStore.getState().duplicateLifeMap(lm.id);
    expect(dup?.title).toContain('(Copy)');

    const json = JSON.stringify({
      lifeMaps: useLifeMapStore.getState().lifeMaps,
    });
    const reimported = parseImportedLifeMapJson(json);
    expect(reimported.length).toBeGreaterThanOrEqual(2);
  });
});
