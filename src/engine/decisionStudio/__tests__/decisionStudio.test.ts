/// <reference types="jest" />

import { buildDefaultWorkspace } from '@/src/store/studioStore';
import {
  decisionWorkspaceSchema,
  evaluateDecisionWorkspace,
  generateDecisionBrief,
  normalizeWeights,
} from '../index';

describe('Decision Studio Engine', () => {
  it('normalizes weights and warns when all weights are zero', () => {
    const zeroRes = normalizeWeights([
      { id: 'financial', label: 'Financial', weight: 0 },
      { id: 'time', label: 'Time', weight: 0 },
    ]);
    expect(zeroRes.warnings.length).toBe(1);
    expect(zeroRes.normalized[0].weightPct).toBe(50);

    const normalRes = normalizeWeights([
      { id: 'financial', label: 'Financial', weight: 60 },
      { id: 'time', label: 'Time', weight: 20 },
    ]);
    expect(normalRes.warnings).toHaveLength(0);
    expect(normalRes.normalized[0].weightPct).toBe(75);
    expect(normalRes.normalized[1].weightPct).toBe(25);
  });

  it('never silently assumes missing financial or criteria values are zero', () => {
    const ws = buildDefaultWorkspace('Career Choice', 'career');
    // Leave all numeric fields undefined on Option A & B
    const res = evaluateDecisionWorkspace(ws);
    expect(res.alternatives[0].financialKnown).toBe(false);
    expect(res.alternatives[0].netFinancialCost).toBeNull();
    expect(res.alternatives[0].missingFinancialFields.length).toBeGreaterThan(0);
    expect(res.alternatives[0].preferenceScore).toBeNull();
    expect(res.uncertainties.length).toBeGreaterThan(0);
  });

  it('keeps financial and preference evaluations separate and flips winner when priorities change', () => {
    const ws = buildDefaultWorkspace('Job Offer A vs B', 'career');
    ws.horizonMonths = 12;
    ws.alternatives = [
      {
        id: 'a',
        name: 'High-Pay Corporate',
        recurringMonthlyCost: 400,
        expectedMonthlyBenefit: 6000,
        timeHoursPerWeek: 58,
        riskLevel: 'low',
        flexibility: 'low',
        convenienceScore: 4,
        longTermBenefitScore: 7,
        pros: ['High salary'],
        cons: ['Long commute'],
        notes: '',
      },
      {
        id: 'b',
        name: 'Balanced Remote',
        recurringMonthlyCost: 100,
        expectedMonthlyBenefit: 4800,
        timeHoursPerWeek: 40,
        riskLevel: 'medium',
        flexibility: 'high',
        convenienceScore: 9,
        longTermBenefitScore: 8,
        pros: ['Remote flexibility'],
        cons: ['Lower base pay'],
        notes: '',
      },
    ];

    // Heavy financial weight -> Option A wins both financial and preference
    ws.criteria = [
      { id: 'financial', label: 'Financial', weight: 80 },
      { id: 'flexibility', label: 'Flexibility', weight: 10 },
      { id: 'convenience', label: 'Convenience', weight: 10 },
    ];
    const finHeavy = evaluateDecisionWorkspace(ws);
    expect(finHeavy.financialLeaderId).toBe('a');
    expect(finHeavy.preferenceLeaderId).toBe('a');

    // Shift priority to flexibility & convenience -> Option B wins preference while A still leads financially
    ws.criteria = [
      { id: 'financial', label: 'Financial', weight: 10 },
      { id: 'flexibility', label: 'Flexibility', weight: 50 },
      { id: 'convenience', label: 'Convenience', weight: 40 },
    ];
    const prefShift = evaluateDecisionWorkspace(ws);
    expect(prefShift.financialLeaderId).toBe('a');
    expect(prefShift.preferenceLeaderId).toBe('b');
    expect(prefShift.leadersDiffer).toBe(true);

    // Flip point: B needs monthly benefit to reach 6000 - (400 - 100) = 5700/mo to match A financially
    const benefitFlip = prefShift.flipPoints.find(
      (f) => f.id === 'fin-monthly-benefit',
    );
    expect(benefitFlip?.valid).toBe(true);
    expect(benefitFlip?.thresholdValue).toBe(5700);
  });

  it('updates financial results when assumptions change and generates factual Decision Brief', () => {
    const ws = buildDefaultWorkspace('Housing Choice', 'housing');
    ws.horizonMonths = 24;
    ws.alternatives = [
      {
        id: 'a',
        name: 'Rent Apt',
        initialCost: 2000,
        recurringMonthlyCost: 1800,
        timeHoursPerWeek: 3,
        riskLevel: 'low',
        flexibility: 'high',
        convenienceScore: 8,
        longTermBenefitScore: 5,
        pros: ['Flexible'],
        cons: ['No equity'],
        notes: '',
      },
      {
        id: 'b',
        name: 'Buy Condo',
        initialCost: 30000,
        recurringMonthlyCost: 1400,
        timeHoursPerWeek: 5,
        riskLevel: 'medium',
        flexibility: 'low',
        convenienceScore: 6,
        longTermBenefitScore: 9,
        pros: ['Builds equity'],
        cons: ['High upfront'],
        notes: '',
      },
    ];

    const res1 = evaluateDecisionWorkspace(ws);
    // Rent: 2000 + 1800*24 = 45200; Buy: 30000 + 1400*24 = 63600
    expect(res1.alternatives[0].netFinancialCost).toBe(45200);
    expect(res1.alternatives[1].netFinancialCost).toBe(63600);
    expect(res1.financialLeaderId).toBe('a');

    // Change horizon to 120 months -> Buy becomes cheaper (30000 + 168000 = 198000 vs 2000 + 216000 = 218000)
    ws.horizonMonths = 120;
    const res2 = evaluateDecisionWorkspace(ws);
    expect(res2.financialLeaderId).toBe('b');

    const brief = generateDecisionBrief(ws, res2, 'USD', 'en-US');
    expect(brief).toContain('TRUEDEAL DECISION BRIEF — Housing Choice');
    expect(brief).toContain('DECISION FLIP POINTS');
    expect(brief).toContain('SCENARIO SIMULATION');
    expect(decisionWorkspaceSchema.safeParse(ws).success).toBe(true);
  });
});
