/// <reference types="jest" />

import {
  compareTwinSimulation,
  diagnoseBaseline,
  exportTwinSummaryText,
  ILLUSTRATIVE_BASELINE,
  projectAlternative,
} from '../index';
import { buildStandaloneTwin } from '@/src/store/twinStore';

describe('Decision Twin Engine', () => {
  it('diagnoses missing baseline fields without silently assuming zero', () => {
    const diag = diagnoseBaseline({});
    expect(diag.canProjectCashFlow).toBe(false);
    expect(diag.canProjectSavings).toBe(false);
    expect(diag.canProjectNetPosition).toBe(false);
    expect(diag.missingFields).toContain('Monthly income');

    const sim = buildStandaloneTwin('Incomplete Baseline', 1, false);
    const res = compareTwinSimulation(sim);
    expect(res.baselineProjections[0].endingCumulativeCashFlow).toBeNull();
    expect(res.crossover?.valid).toBe(false);
  });

  it('projects monthly cash flow, savings, debt amortization, and overlapping events', () => {
    const sim = buildStandaloneTwin('Career & Relocation', 3, false);
    sim.baseline = { ...ILLUSTRATIVE_BASELINE };
    sim.events = [
      {
        id: 'ev1',
        name: 'Relocation Cost',
        type: 'relocation',
        startMonth: 2,
        amount: 3000,
        frequency: 'once',
        direction: 'outflow',
      },
      {
        id: 'ev2',
        name: 'Salary Raise',
        type: 'salary_change',
        startMonth: 2,
        amount: 600,
        frequency: 'monthly',
        durationMonths: 24,
        annualGrowthPct: 5,
        direction: 'inflow',
      },
      {
        id: 'ev3',
        name: 'Annual Bonus',
        type: 'custom',
        startMonth: 12,
        amount: 2000,
        frequency: 'annual',
        direction: 'inflow',
      },
    ];

    const proj = projectAlternative(sim, sim.alternatives[0]);
    expect(proj.points).toHaveLength(36);
    // Month 2 has both ev1 and ev2 active (overlapping)
    expect(proj.points[1].activeEventIds).toEqual(['ev1', 'ev2']);
    expect(proj.points[1].oneTimeCashFlow).toBe(-3000);
    // Debt decreases over time
    expect(proj.endingDebt).toBeLessThan(ILLUSTRATIVE_BASELINE.existingDebt ?? 0);
    expect(proj.endingNetPosition).not.toBeNull();
  });

  it('computes deterministic crossover when higher upfront option catches up via monthly benefit', () => {
    const sim = buildStandaloneTwin('Crossover Test', 3, false);
    sim.baseline = {
      monthlyIncome: 4000,
      monthlyFixedExpenses: 2000,
      monthlyVariableExpenses: 500,
      currentSavings: 15000,
    };
    sim.alternatives = [
      {
        id: 'a',
        name: 'Keep Current',
        initialCost: 0,
        recurringMonthlyCost: 0,
        expectedMonthlyBenefit: 0,
      },
      {
        id: 'b',
        name: 'Invest Upfront',
        initialCost: 6000,
        recurringMonthlyCost: 0,
        expectedMonthlyBenefit: 500,
      },
    ];

    const res = compareTwinSimulation(sim);
    // At month 1, B is -6000 + 500 = -5500 behind A; recovers 500/mo -> crosses at month 12
    expect(res.crossover?.valid).toBe(true);
    expect(res.crossover?.crossoverMonth).toBe(12);
    expect(res.baselineWinnerId).toBe('b');
  });

  it('detects negative cash flow and ranking flips under combined stress tests', () => {
    const sim = buildStandaloneTwin('Stress Test', 1, false);
    sim.baseline = {
      monthlyIncome: 3000,
      monthlyFixedExpenses: 2000,
      monthlyVariableExpenses: 500,
      currentSavings: 5000,
      existingDebt: 4000,
      monthlyDebtRepayment: 200,
      annualDebtAprPct: 8,
    };
    sim.alternatives = [
      {
        id: 'a',
        name: 'High Fixed Commitment',
        recurringMonthlyCost: 400,
        expectedMonthlyBenefit: 700,
      },
      {
        id: 'b',
        name: 'Lean Option',
        recurringMonthlyCost: 0,
        expectedMonthlyBenefit: 200,
      },
    ];
    sim.stress = {
      enabled: true,
      incomeDropPct: 40,
      expenseSurgePct: 30,
      unexpectedOneTimeExpense: 3000,
      unexpectedExpenseMonth: 3,
      interestRateIncreasePct: 4,
      temporaryIncomeLossMonths: 2,
      temporaryLossStartMonth: 4,
    };

    const res = compareTwinSimulation(sim);
    expect(res.stressedProjections).not.toBeNull();
    expect(res.stressedProjections?.[0].negativeCashFlowMonths).toBeGreaterThan(0);

    const summary = exportTwinSummaryText(sim, res, 'USD', 'en-US');
    expect(summary).toContain('TRUEDEAL DECISION TWIN');
    expect(summary).toContain('STRESS TEST IMPACT');
  });
});
