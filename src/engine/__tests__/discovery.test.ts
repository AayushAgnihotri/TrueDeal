/// <reference types="jest" />

import { parseProductUrl, scanDecision } from '../index';
import { validateExplainPayload } from '../../../worker/src/index';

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

  it('parses product URLs without inventing missing prices', () => {
    const valid = parseProductUrl(
      'https://www.amazon.in/apple-macbook-air-m3-laptop/dp/B0CX123456',
    );
    expect(valid.valid).toBe(true);
    expect(valid.marketplace).toBe('Amazon');
    expect(valid.suggestedCategory).toBe('device');
    expect(valid.extractedPrice).toBeNull();
    expect(valid.requiresUserVerification).toContain('price');

    const withPrice = parseProductUrl(
      'https://www.flipkart.com/lg-washing-machine/p/itm123?price=32000',
    );
    expect(withPrice.valid).toBe(true);
    expect(withPrice.marketplace).toBe('Flipkart');
    expect(withPrice.extractedPrice).toBe(32000);
    expect(withPrice.requiresUserVerification).not.toContain('price');

    const invalid = parseProductUrl('not-a-url');
    expect(invalid.valid).toBe(false);

    const badProto = parseProductUrl('ftp://example.com/item');
    expect(badProto.valid).toBe(false);
  });

  it('validates worker AI explain payloads strictly', () => {
    expect(
      validateExplainPayload({
        templateId: 'device',
        currency: 'USD',
        locale: 'en-US',
        headlineLabel: 'True Cost / month',
        headlineValue: '$35.00',
        insightMessage: 'Resale offsets 25% of purchase price.',
      }),
    ).not.toBeNull();

    expect(
      validateExplainPayload({
        templateId: 'device',
        currency: 'INVALID',
        locale: 'en-US',
        headlineLabel: 'x',
        headlineValue: 'y',
        insightMessage: 'z',
      }),
    ).toBeNull();
  });
});
