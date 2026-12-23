/// <reference types="jest" />

import { getTemplateDefaults, TEMPLATES } from '../index';

describe('template definitions', () => {
  it('defines all 6 required templates with valid bounds', () => {
    const ids = Object.keys(TEMPLATES) as (keyof typeof TEMPLATES)[];
    expect(ids).toEqual(
      expect.arrayContaining([
        'device',
        'appliance',
        'subscription',
        'compare-product',
        'compare-subscription',
        'job',
      ]),
    );

    for (const id of ids) {
      const tpl = TEMPLATES[id];
      expect(tpl.fields.length).toBeGreaterThan(0);
      for (const f of tpl.fields) {
        expect(f.min).toBeLessThan(f.max);
        expect(f.step).toBeGreaterThan(0);
      }
    }
  });

  it('returns locale-aware defaults for USD and INR', () => {
    const usd = getTemplateDefaults(TEMPLATES.device, 'USD');
    const inr = getTemplateDefaults(TEMPLATES.device, 'INR');
    expect(usd.purchasePrice).toBe(800);
    expect(inr.purchasePrice).toBe(65000);
  });
});
