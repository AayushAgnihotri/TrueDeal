/// <reference types="jest" />

import { evaluateDecisionWorkspace } from '@/src/engine/decisionStudio';
import { compareTwinSimulation } from '@/src/engine/decisionTwin';
import { evaluateLifeMapPortfolio } from '@/src/engine/lifeMap';
import {
  detectAllOpportunities,
  evaluateDecisionDrift,
} from '@/src/engine/opportunityRadar';
import { buildDefaultRadarState } from '@/src/services/radarStorage';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import {
  applyApprovedStudioUpdate,
  computeDecisionLifecycleStage,
  isRecordStaleRelativeToContext,
  previewStudioAssumptionUpdate,
} from '../index';

describe('P9.5 Cross-Feature Integration Journeys', () => {
  it('Test A (Relocation): Studio + PersonalContext -> Twin -> LifeMap -> Radar rent drift -> stale & approved recalc', () => {
    usePersonalContextStore.getState().updateFields({
      preferredCurrency: 'USD',
      monthlyIncome: 6500,
      fixedMonthlyExpenses: 1800,
      variableMonthlyExpenses: 600,
      currentSavings: 20000,
    });
    const ctx = usePersonalContextStore.getState().context;

    const studio = useStudioStore
      .getState()
      .createWorkspace('Relocation Offer', 'career');
    const updatedStudio = {
      ...studio,
      horizonMonths: 12,
      personalContextSyncedAt: ctx.updatedAt,
      alternatives: [
        {
          id: 'a',
          name: 'Relocate City A',
          recurringMonthlyCost: 1500,
          expectedMonthlyBenefit: 6500,
          pros: ['Higher pay'],
          cons: ['Higher rent'],
          notes: '',
        },
        {
          id: 'b',
          name: 'Stay Local',
          recurringMonthlyCost: 900,
          expectedMonthlyBenefit: 5600,
          pros: ['Lower rent'],
          cons: ['Lower pay'],
          notes: '',
        },
      ],
    };
    useStudioStore.getState().upsertWorkspace(updatedStudio);

    const twin = useTwinStore
      .getState()
      .createOrOpenFromStudio(updatedStudio, ctx);
    expect(twin.baseline.monthlyIncome).toBe(6500);

    const lm = useLifeMapStore
      .getState()
      .createLifeMap('Relocation Portfolio', 'USD', 3, false);
    useLifeMapStore.getState().upsertLifeMap({
      ...lm,
      baseline: twin.baseline,
      baselineSyncedAt: ctx.updatedAt,
    });
    useLifeMapStore.getState().addDecisionEntry(lm.id, {
      sourceKind: 'twin',
      sourceId: twin.id,
      title: twin.title,
      status: 'planned',
      startMonth: 1,
      currency: 'USD',
    });

    // Radar records changed rent observation -> recurringMonthlyCost jumped to 2600
    const mon = useRadarStore.getState().addMonitoredDecision({
      sourceKind: 'studio',
      sourceId: updatedStudio.id,
      title: updatedStudio.title,
      currency: 'USD',
      originalSnapshot: {
        recurringMonthlyCost: 1500,
        expectedMonthlyBenefit: 6500,
        preferredId: 'a',
        preferredName: 'Relocate City A',
      },
      actuals: {},
    });
    useRadarStore
      .getState()
      .updateDecisionActuals(mon.id, { recurringMonthlyCost: 2600 });

    const monitored = useRadarStore
      .getState()
      .monitoredDecisions.find((m) => m.id === mon.id)!;
    const drift = evaluateDecisionDrift(monitored, {
      studios: [updatedStudio],
      twins: [twin],
      lifeMaps: [],
    });
    expect(drift.isMaterial).toBe(true);
    expect(drift.preferenceChanged).toBe(true);

    const stage = computeDecisionLifecycleStage({
      studio: updatedStudio,
      hasLinkedTwin: true,
      lifeMapEntries: useLifeMapStore
        .getState()
        .lifeMaps.find((x) => x.id === lm.id)!.entries,
      monitored,
      drift,
    });
    expect(stage).toBe('reassessment');

    // Preview & approve update
    const preview = previewStudioAssumptionUpdate(
      updatedStudio,
      'recurringMonthlyCost',
      2600,
      'a',
    );
    expect(preview.preferenceChanged).toBe(true);
    const revised = applyApprovedStudioUpdate(
      updatedStudio,
      'recurringMonthlyCost',
      2600,
      'Approved rent update from Radar',
      'a',
    );
    expect(revised.revisions).toHaveLength(1);
    expect(revised.alternatives[0].recurringMonthlyCost).toBe(2600);
  });

  it('Test B (Car ownership): Studio -> Twin -> LifeMap deduplicates without double-counting', () => {
    const carStudio = useStudioStore
      .getState()
      .createWorkspace('EV Purchase', 'vehicle');
    const configured = {
      ...carStudio,
      alternatives: [
        {
          id: 'ev',
          name: 'Compact EV',
          initialCost: 5000,
          recurringMonthlyCost: 350,
          pros: [],
          cons: [],
          notes: '',
        },
      ],
    };
    useStudioStore.getState().upsertWorkspace(configured);

    const carTwin = useTwinStore.getState().createOrOpenFromStudio(configured);
    const lm = useLifeMapStore.getState().createLifeMap('Car Plan', 'USD', 1);
    useLifeMapStore.getState().upsertLifeMap({
      ...lm,
      baseline: {
        monthlyIncome: 5000,
        monthlyFixedExpenses: 2000,
        monthlyVariableExpenses: 500,
        currentSavings: 15000,
      },
    });
    useLifeMapStore.getState().addDecisionEntry(lm.id, {
      sourceKind: 'studio',
      sourceId: configured.id,
      title: configured.title,
      status: 'active',
      startMonth: 1,
      currency: 'USD',
    });
    useLifeMapStore.getState().addDecisionEntry(lm.id, {
      sourceKind: 'twin',
      sourceId: carTwin.id,
      title: carTwin.title,
      status: 'active',
      startMonth: 1,
      currency: 'USD',
    });

    const latestLm = useLifeMapStore
      .getState()
      .lifeMaps.find((m) => m.id === lm.id)!;
    const portfolio = evaluateLifeMapPortfolio(latestLm, {
      studios: [configured],
      twins: [carTwin],
    });
    expect(portfolio.skippedDoubleCountedTitles).toEqual(['EV Purchase']);
    // Month 1: 5000 - 2000 - 500 - 350 - 5000 = -2850 (not -8200!)
    expect(portfolio.points[0].netCashFlow).toBe(-2850);
  });

  it('Test C (Recurring expenses): Radar recurring expense -> LifeMap -> rate update flows into projection', () => {
    const rec = useRadarStore.getState().addRecurringExpense({
      serviceName: 'Fiber + Cloud',
      amount: 100,
      currency: 'USD',
      frequency: 'monthly',
      nextRenewalDate: '2026-07-01',
      reminderDaysBefore: 14,
      notes: '',
    });

    const lm = useLifeMapStore
      .getState()
      .createLifeMap('Recurring Check', 'USD', 1);
    useLifeMapStore.getState().upsertLifeMap({
      ...lm,
      baseline: {
        monthlyIncome: 3000,
        monthlyFixedExpenses: 1000,
        monthlyVariableExpenses: 500,
        currentSavings: 5000,
      },
    });
    useLifeMapStore.getState().addDecisionEntry(lm.id, {
      sourceKind: 'recurring',
      sourceId: rec.id,
      title: rec.serviceName,
      status: 'active',
      startMonth: 1,
      currency: 'USD',
    });

    const latestLm = useLifeMapStore
      .getState()
      .lifeMaps.find((m) => m.id === lm.id)!;
    const res1 = evaluateLifeMapPortfolio(latestLm, {
      studios: [],
      twins: [],
      recurringExpenses: useRadarStore.getState().recurringExpenses,
    });
    expect(res1.points[0].netCashFlow).toBe(1400);

    // Update recurring rate to 250/mo
    useRadarStore.getState().updateRecurringAmount(rec.id, 250);
    const res2 = evaluateLifeMapPortfolio(latestLm, {
      studios: [],
      twins: [],
      recurringExpenses: useRadarStore.getState().recurringExpenses,
    });
    expect(res2.points[0].netCashFlow).toBe(1250);
  });

  it('Test D & E (Shared assumptions & Versioning): Context change marks stale without mutating saved results', () => {
    const t1 = '2026-06-01T10:00:00.000Z';
    const t2 = '2026-06-02T10:00:00.000Z';

    const studio = useStudioStore
      .getState()
      .createWorkspace('Course ROI', 'education');
    const savedStudio = {
      ...studio,
      personalContextSyncedAt: t1,
      alternatives: [
        {
          id: 'c1',
          name: 'Bootcamp',
          initialCost: 5000,
          recurringMonthlyCost: 0,
          expectedMonthlyBenefit: 800,
          pros: [],
          cons: [],
          notes: '',
        },
      ],
    };
    const origEval = evaluateDecisionWorkspace(savedStudio);
    const revised = applyApprovedStudioUpdate(
      savedStudio,
      'initialCost',
      7000,
      'Tuition updated',
      'c1',
      t2,
    );

    expect(revised.revisions?.[0].previousMetric).toBe(
      origEval.alternatives[0].netFinancialCost,
    );
    expect(revised.revisions?.[0].revision).toBe(1);

    // Updating PersonalContext marks t1-synced records as stale, without changing savedStudio values
    const ctx = {
      ...usePersonalContextStore.getState().context,
      updatedAt: t2,
    };
    expect(
      isRecordStaleRelativeToContext(savedStudio.personalContextSyncedAt, ctx),
    ).toBe(true);
    expect(savedStudio.alternatives[0].initialCost).toBe(5000);

    // Duplicate event prevention check
    const radarState = buildDefaultRadarState();
    expect(
      detectAllOpportunities(
        radarState,
        { studios: [savedStudio], twins: [], lifeMaps: [] },
        'en-US',
      ),
    ).toHaveLength(0);
    expect(compareTwinSimulation).toBeDefined();
  });
});
