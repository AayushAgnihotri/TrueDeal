/// <reference types="jest" />

import { buildDefaultWorkspace } from '@/src/store/studioStore';
import { parseImportedTwinJson } from '@/src/services/twinStorage';
import { useTwinStore } from '@/src/store/twinStore';

describe('Decision Twin Persistence & Store', () => {
  it('creates from Studio, adds/edits/duplicates events, and exports/reimports simulations', () => {
    const ws = buildDefaultWorkspace('Vehicle Choice', 'vehicle');
    const store = useTwinStore.getState();

    const sim = store.createOrOpenFromStudio(ws);
    expect(sim.studioWorkspaceId).toBe(ws.id);

    const ev = useTwinStore.getState().addEvent(sim.id, {
      name: 'Down Payment',
      type: 'vehicle_purchase',
      startMonth: 1,
      amount: 5000,
      frequency: 'once',
      direction: 'asset_purchase',
    });
    expect(ev).not.toBeNull();

    if (ev) {
      useTwinStore.getState().updateEvent(sim.id, {
        ...ev,
        amount: 6000,
      });
      useTwinStore.getState().duplicateEvent(sim.id, ev.id);
    }

    const updated = useTwinStore
      .getState()
      .simulations.find((s) => s.id === sim.id);
    expect(updated?.events).toHaveLength(2);
    expect(updated?.events[0].amount).toBe(6000);

    const dup = useTwinStore.getState().duplicateSimulation(sim.id);
    expect(dup?.title).toContain('(Copy)');

    const json = JSON.stringify({
      simulations: useTwinStore.getState().simulations,
    });
    const reimported = parseImportedTwinJson(json);
    expect(reimported.length).toBeGreaterThanOrEqual(2);
  });
});
