/// <reference types="jest" />

import { buildDefaultWorkspace } from '@/src/store/studioStore';
import { buildDefaultRadarState } from '@/src/services/radarStorage';
import {
  appendPriceObservation,
  computeAnnualizedCost,
  detectAllOpportunities,
  detectPriceOpportunities,
  detectRecurringOpportunities,
  evaluateDecisionDrift,
  summarizeWatchlistItem,
  WatchlistItem,
} from '../index';

describe('Opportunity Radar Engine', () => {
  it('detects target price reached, price decreases, and price increases from observations', () => {
    const now = '2026-06-01T10:00:00.000Z';
    let item: WatchlistItem = {
      id: 'wl-1',
      name: 'MacBook Air',
      merchant: 'Amazon',
      currency: 'USD',
      targetPrice: 950,
      maxPrice: 1100,
      paused: false,
      history: [],
      createdAt: now,
      updatedAt: now,
    };

    // Missing observations handled cleanly
    expect(summarizeWatchlistItem(item).hasObservation).toBe(false);
    expect(detectPriceOpportunities([item], 'en-US', now)).toHaveLength(0);

    // Record initial 1150, then drop to 920 (triggers both target_price_reached and price_decreased)
    item = appendPriceObservation(item, 1150, 'Amazon', 'user_entered', now);
    item = appendPriceObservation(item, 920, 'Amazon', 'verified_observation', now);

    const opps = detectPriceOpportunities([item], 'en-US', now);
    expect(opps.some((o) => o.type === 'target_price_reached')).toBe(true);
    expect(opps.some((o) => o.type === 'price_decreased')).toBe(true);

    // Price spike above maxPrice
    item = appendPriceObservation(item, 1200, 'Amazon', 'user_entered', now);
    const hikeOpps = detectPriceOpportunities([item], 'en-US', now);
    expect(hikeOpps.some((o) => o.type === 'price_increased')).toBe(true);
  });

  it('computes annualized recurring cost, upcoming renewals, and rate hikes', () => {
    const now = '2026-06-01T10:00:00.000Z';
    const rec = {
      id: 'rec-1',
      serviceName: 'Cloud Suite',
      amount: 25,
      previousAmount: 18,
      currency: 'USD',
      frequency: 'monthly' as const,
      nextRenewalDate: '2026-06-10',
      reminderDaysBefore: 14,
      paused: false,
      notes: '',
      createdAt: now,
      updatedAt: now,
    };

    expect(computeAnnualizedCost(rec)).toBe(300);
    const opps = detectRecurringOpportunities([rec], 'en-US', now);
    expect(opps.some((o) => o.type === 'renewal_approaching')).toBe(true);
    expect(opps.some((o) => o.type === 'price_increased')).toBe(true);
  });

  it('detects decision drift and preference flip without mutating original Studio workspace', () => {
    const studio = buildDefaultWorkspace('Commute vs Remote', 'career');
    studio.horizonMonths = 12;
    studio.criteria = [{ id: 'financial', label: 'Financial', weight: 100 }];
    studio.alternatives = [
      {
        id: 'a',
        name: 'Office Role',
        recurringMonthlyCost: 200,
        expectedMonthlyBenefit: 5000,
        pros: [],
        cons: [],
        notes: '',
      },
      {
        id: 'b',
        name: 'Remote Role',
        recurringMonthlyCost: 50,
        expectedMonthlyBenefit: 4600,
        pros: [],
        cons: [],
        notes: '',
      },
    ];

    const drift = evaluateDecisionDrift(
      {
        id: 'mon-1',
        sourceKind: 'studio',
        sourceId: studio.id,
        title: studio.title,
        currency: 'USD',
        paused: false,
        originalSnapshot: {
          recurringMonthlyCost: 200,
          expectedMonthlyBenefit: 5000,
          preferredId: 'a',
          preferredName: 'Office Role',
        },
        actuals: {
          recurringMonthlyCost: 800, // actual commute/rent jumped -> net 5000-800 = 4200 < 4550
        },
        lastCheckedAt: '2026-06-01T00:00:00.000Z',
      },
      { studios: [studio], twins: [], lifeMaps: [] },
    );

    expect(drift.preferenceChanged).toBe(true);
    expect(drift.recalculatedPreferredName).toBe('Remote Role');
    expect(drift.isMaterial).toBe(true);
    // Original Studio record untouched
    expect(studio.alternatives[0].recurringMonthlyCost).toBe(200);
  });

  it('prevents duplicate alerts for unchanged observations and preserves triaged statuses', () => {
    const now = '2026-06-01T10:00:00.000Z';
    const state = buildDefaultRadarState();
    let item: WatchlistItem = {
      id: 'wl-dedupe',
      name: 'Monitor',
      merchant: 'Best Buy',
      currency: 'USD',
      targetPrice: 400,
      paused: false,
      history: [],
      createdAt: now,
      updatedAt: now,
    };
    item = appendPriceObservation(item, 380, 'Best Buy', 'user_entered', now);
    state.watchlists = [item];

    const firstPass = detectAllOpportunities(
      state,
      { studios: [], twins: [], lifeMaps: [] },
      'en-US',
      now,
    );
    expect(firstPass).toHaveLength(1);

    // User marks it investigating; second pass with same observation must not duplicate or overwrite status
    state.opportunities = [{ ...firstPass[0], status: 'investigating' }];
    const secondPass = detectAllOpportunities(
      state,
      { studios: [], twins: [], lifeMaps: [] },
      'en-US',
      now,
    );
    expect(secondPass).toHaveLength(1);
    expect(secondPass[0].status).toBe('investigating');
  });
});
