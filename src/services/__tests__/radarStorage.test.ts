/// <reference types="jest" />

import { parseImportedRadarJson } from '@/src/services/radarStorage';
import { useRadarStore } from '@/src/store/radarStore';

describe('Opportunity Radar Persistence & Store', () => {
  it('manages watchlists, observations, recurring expenses, opportunity statuses, and JSON import', () => {
    const store = useRadarStore.getState();

    const wl = store.addWatchlist({
      name: 'Noise Cancelling Headphones',
      merchant: 'Amazon',
      currency: 'USD',
      targetPrice: 250,
      initialObservedPrice: 300,
    });
    expect(wl.history).toHaveLength(1);

    useRadarStore
      .getState()
      .recordWatchlistPrice(wl.id, 240, 'Amazon', 'user_entered');
    useRadarStore
      .getState()
      .refreshOpportunities({ studios: [], twins: [], lifeMaps: [] }, 'en-US');

    const opps = useRadarStore.getState().opportunities;
    expect(opps.length).toBeGreaterThanOrEqual(1);

    useRadarStore.getState().updateOpportunityStatus(opps[0].id, 'resolved');
    expect(useRadarStore.getState().opportunities[0].status).toBe('resolved');

    const json = JSON.stringify({
      schemaVersion: useRadarStore.getState().schemaVersion,
      watchlists: useRadarStore.getState().watchlists,
      recurringExpenses: useRadarStore.getState().recurringExpenses,
      monitoredDecisions: useRadarStore.getState().monitoredDecisions,
      opportunities: useRadarStore.getState().opportunities,
      notificationPrefs: useRadarStore.getState().notificationPrefs,
    });

    const parsed = parseImportedRadarJson(json);
    expect(parsed).not.toBeNull();
    expect(parsed?.watchlists).toHaveLength(1);
  });
});
