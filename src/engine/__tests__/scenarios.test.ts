/// <reference types="jest" />

import {
  analyzeDecisionRobustness,
  calculateCostOfWaiting,
  calculateDeviceTco,
  evaluateCostScenarios,
  rankInputSensitivity,
} from '../index';

describe('P1: Decision Engine v2 (scenarios, sensitivity ranking, robustness, waiting)', () => {
  const baseDevice = {
    purchasePrice: 1000,
    accessories: 50,
    setupOneTime: 0,
    extendedWarranty: 0,
    monthlyRecurring: 10,
    expectedRepairs: 100,
    ownershipYears: 3,
    resaleValue: 300,
  };

  it('evaluates Best / Expected / Worst scenarios deterministically', () => {
    const range = evaluateCostScenarios(
      baseDevice,
      (inp) => calculateDeviceTco(inp).value.totalCost,
    );
    expect(range.expected).toBe(1210);
    expect(range.best).toBeLessThan(range.expected);
    expect(range.worst).toBeGreaterThan(range.expected);
    expect(range.spread).toBe(range.worst - range.best);
  });

  it('ranks input sensitivity by absolute impact range', () => {
    const ranked = rankInputSensitivity(
      baseDevice,
      [
        { key: 'purchasePrice', label: 'Purchase price', min: 0, max: 5000 },
        { key: 'resaleValue', label: 'Resale value', min: 0, max: 5000 },
        { key: 'expectedRepairs', label: 'Repairs', min: 0, max: 2000 },
        { key: 'setupOneTime', label: 'Setup', min: 0, max: 1000 },
      ],
      (inp) => calculateDeviceTco(inp).value.totalCost,
    );
    expect(ranked[0].key).toBe('purchasePrice');
    expect(ranked[0].impactRange).toBe(200);
    expect(ranked.some((r) => r.key === 'setupOneTime')).toBe(false);
  });

  it('classifies decision robustness across Robust, Moderate, and Fragile', () => {
    expect(analyzeDecisionRobustness(250, 1000).level).toBe('Robust');
    expect(analyzeDecisionRobustness(100, 1000).level).toBe('Moderate');
    expect(analyzeDecisionRobustness(20, 1000).level).toBe('Fragile');
  });

  it('calculates cost of waiting across positive, negative, and neutral cases', () => {
    const costlyWait = calculateCostOfWaiting({
      upfrontCost: 1000,
      monthlySavingsIfActNow: 50,
      delayMonths: 6,
      expectedPriceChangePct: 5,
      annualReturnPct: 4,
    });
    expect(costlyWait.missedSavings).toBe(300);
    expect(costlyWait.netCostOfWaiting).toBeGreaterThan(300);
    expect(costlyWait.verdict).toContain('costs');

    const beneficialWait = calculateCostOfWaiting({
      upfrontCost: 1000,
      monthlySavingsIfActNow: 0,
      delayMonths: 6,
      expectedPriceChangePct: -10,
      annualReturnPct: 6,
    });
    expect(beneficialWait.netCostOfWaiting).toBeLessThan(0);
    expect(beneficialWait.verdict).toContain('saves');

    const neutral = calculateCostOfWaiting({
      upfrontCost: 0,
      monthlySavingsIfActNow: 0,
      delayMonths: 0,
      expectedPriceChangePct: 0,
      annualReturnPct: 0,
    });
    expect(neutral.netCostOfWaiting).toBe(0);
    expect(neutral.verdict).toContain('neutral');
  });
});
