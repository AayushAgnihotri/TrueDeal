/// <reference types="jest" />

import { buildDefaultWorkspace } from '@/src/store/studioStore';
import { buildTwinFromStudio } from '@/src/store/twinStore';
import { buildDefaultLifeMap } from '@/src/store/lifeMapStore';
import {
  evaluateLifeMapPortfolio,
  exportLifeMapSummaryText,
} from '../index';

describe('LifeMap Portfolio Engine', () => {
  it('aggregates multiple decisions on one baseline, detects collisions, and evaluates runway & 3+ scenarios', () => {
    const moveStudio = buildDefaultWorkspace('Relocation', 'housing');
    moveStudio.alternatives[0] = {
      ...moveStudio.alternatives[0],
      initialCost: 4000,
      recurringMonthlyCost: 2200,
    };

    const carStudio = buildDefaultWorkspace('Vehicle Purchase', 'vehicle');
    carStudio.alternatives[0] = {
      ...carStudio.alternatives[0],
      initialCost: 3500,
      recurringMonthlyCost: 600,
    };

    const lm = buildDefaultLifeMap('2026 Plan', 'USD', 1, false);
    lm.baseline = {
      monthlyIncome: 4500,
      monthlyFixedExpenses: 1800,
      monthlyVariableExpenses: 500,
      currentSavings: 6000,
    };
    lm.entries = [
      {
        id: 'e1',
        sourceKind: 'studio',
        sourceId: moveStudio.id,
        title: 'Relocation',
        status: 'active',
        startMonth: 1,
        currency: 'USD',
      },
      {
        id: 'e2',
        sourceKind: 'studio',
        sourceId: carStudio.id,
        title: 'Vehicle Purchase',
        status: 'planned',
        startMonth: 1,
        currency: 'USD',
      },
    ];

    const res = evaluateLifeMapPortfolio(lm, {
      studios: [moveStudio, carStudio],
      twins: [],
    });

    // Month 1: 4500 - 1800 - 500 - 2200 - 600 - 7500 = -8100 -> savings 6000 - 8100 = -2100
    expect(res.collisions.some((c) => c.type === 'same_month_commitments')).toBe(
      true,
    );
    expect(res.collisions.some((c) => c.type === 'monthly_deficit')).toBe(true);
    expect(res.collisions.some((c) => c.type === 'savings_shortfall')).toBe(true);
    expect(res.runway.computable).toBe(true);
    expect(res.runway.depletionMonth).toBe(1);
    expect(res.scenarioComparisons).toHaveLength(3);

    const summary = exportLifeMapSummaryText(lm, res, 'en-US');
    expect(summary).toContain('TRUEDEAL LIFEMAP PORTFOLIO');
    expect(summary).toContain('DETECTED COLLISIONS');
  });

  it('prevents double-counting when both Studio and its linked Twin are included', () => {
    const studio = buildDefaultWorkspace('Course', 'education');
    studio.alternatives[0] = {
      ...studio.alternatives[0],
      initialCost: 2000,
      recurringMonthlyCost: 200,
    };
    const twin = buildTwinFromStudio(studio);

    const lm = buildDefaultLifeMap('Dedup Test', 'USD', 1, false);
    lm.baseline = {
      monthlyIncome: 5000,
      monthlyFixedExpenses: 2000,
      monthlyVariableExpenses: 500,
      currentSavings: 10000,
    };
    lm.entries = [
      {
        id: 'e-studio',
        sourceKind: 'studio',
        sourceId: studio.id,
        title: 'Course Studio',
        status: 'active',
        startMonth: 1,
        currency: 'USD',
      },
      {
        id: 'e-twin',
        sourceKind: 'twin',
        sourceId: twin.id,
        title: 'Course Twin',
        status: 'active',
        startMonth: 1,
        currency: 'USD',
      },
    ];

    const res = evaluateLifeMapPortfolio(lm, {
      studios: [studio],
      twins: [twin],
    });
    expect(res.skippedDoubleCountedTitles).toEqual(['Course Studio']);
    // Only counted once: Month 1 = 5000 - 2000 - 500 - 200 - 2000 = 300
    expect(res.points[0].netCashFlow).toBe(300);
  });

  it('excludes cancelled/rejected decisions, flags currency mismatch & missing data', () => {
    const studio = buildDefaultWorkspace('Euro Trip', 'lifestyle');
    studio.alternatives[0] = {
      ...studio.alternatives[0],
      initialCost: 1000,
    };

    const lm = buildDefaultLifeMap('Edge Cases', 'USD', 1, false);
    lm.entries = [
      {
        id: 'e-eur',
        sourceKind: 'studio',
        sourceId: studio.id,
        title: 'Euro Trip',
        status: 'planned',
        startMonth: 1,
        currency: 'EUR', // no conversionRateToPortfolio
      },
      {
        id: 'e-cancel',
        sourceKind: 'studio',
        sourceId: studio.id,
        title: 'Cancelled Trip',
        status: 'cancelled',
        startMonth: 1,
        currency: 'USD',
      },
    ];

    const res = evaluateLifeMapPortfolio(lm, {
      studios: [studio],
      twins: [],
    });
    expect(res.currencyErrors.length).toBe(1);
    expect(res.runway.computable).toBe(false);
    expect(res.points[0].activeEntryIds).not.toContain('e-cancel');
  });
});
