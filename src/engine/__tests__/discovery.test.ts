/// <reference types="jest" />

import { scanDecision } from '../index';

describe('Phase 4: Decision Scanner (discovery.ts)', () => {
  it('scans a device purchase and generates prefill values', () => {
    const res = scanDecision({
      category: 'device',
      headlinePrice: 1000,
      years: 3,
      upkeep: 'medium',
      currency: 'USD',
      locale: 'en-US',
    });
    expect(res.recommendedTemplate).toBe('device');
    expect(res.estimatedTotalCost).toBe(910);
    expect(res.estimatedMonthlyCost).toBe(25.28);
    expect(res.hiddenCostPct).toBe(16);
    expect(res.prefillValues.purchasePrice).toBe(1000);
    expect(res.prefillValues.resaleValue).toBe(250);
  });

  it('scans car, appliance, and subscription categories safely', () => {
    const car = scanDecision({
      category: 'car',
      headlinePrice: 30000,
      years: 5,
      upkeep: 'high',
      currency: 'USD',
      locale: 'en-US',
    });
    expect(car.recommendedTemplate).toBe('car');
    expect(car.hiddenRisks.length).toBeGreaterThan(0);

    const appliance = scanDecision({
      category: 'appliance',
      headlinePrice: 500,
      years: 5,
      upkeep: 'low',
      currency: 'INR',
      locale: 'en-IN',
    });
    expect(appliance.prefillValues.tariffPerKWh).toBe(8);

    const sub = scanDecision({
      category: 'subscription',
      headlinePrice: 20,
      years: 2,
      upkeep: 'medium',
      currency: 'USD',
      locale: 'en-US',
    });
    expect(sub.recommendedTemplate).toBe('subscription');
    expect(sub.prefillValues.durationMonths).toBe(24);
    expect(sub.prefillValues.annualIncreasePct).toBe(8);
  });
});
