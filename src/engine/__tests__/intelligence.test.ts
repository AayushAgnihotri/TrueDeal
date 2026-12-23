/// <reference types="jest" />

import {
  analyzeTopCostDriver,
  buildJobTimeIntelligence,
  buildProductMarginIntelligence,
  calculateOpportunityCost,
} from '../index';

describe('decision intelligence helpers', () => {
  it('computes compound opportunity cost accurately', () => {
    const res = calculateOpportunityCost(1000, 5, 7);
    expect(res.principal).toBe(1000);
    expect(res.futureValue).toBe(1402.55);
    expect(res.investmentGain).toBe(402.55);

    const zero = calculateOpportunityCost(-100, 0, 10);
    expect(zero.futureValue).toBe(0);
    expect(zero.investmentGain).toBe(0);
  });

  it('identifies the top positive cost driver ignoring deductions', () => {
    const driver = analyzeTopCostDriver(
      [
        { label: 'Purchase price', amount: 800 },
        { label: 'Accessories', amount: 200 },
        { label: 'Resale', amount: 500, isDeduction: true },
      ],
      'USD',
      'en-US',
    );
    expect(driver).not.toBeNull();
    expect(driver?.topLabel).toBe('Purchase price');
    expect(driver?.topSharePct).toBe(80);

    expect(
      analyzeTopCostDriver(
        [{ label: 'Resale', amount: 500, isDeduction: true }],
        'USD',
        'en-US',
      ),
    ).toBeNull();
  });

  it('builds job time-reclaimed intelligence', () => {
    const insights = buildJobTimeIntelligence(242, 187);
    expect(insights[0]).toContain('Job B reclaims 55 hrs/month');
    expect(insights[0]).toContain('660 hrs/year');

    const equal = buildJobTimeIntelligence(160, 160);
    expect(equal[0]).toContain('exact same monthly time commitment');
  });

  it('builds product margin-of-safety intelligence', () => {
    const insights = buildProductMarginIntelligence(
      690,
      840,
      36,
      'Option A',
      'Option B',
      'USD',
      'en-US',
    );
    expect(insights[0]).toContain('Option A leads by 18%');
    expect(insights[0]).toContain('$4.17/mo');

    const tie = buildProductMarginIntelligence(
      500,
      500,
      12,
      'A',
      'B',
      'USD',
      'en-US',
    );
    expect(tie[0]).toContain('identical total cost');
  });
});
