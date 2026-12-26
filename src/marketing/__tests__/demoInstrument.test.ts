/// <reference types="jest" />
import {
  calculateDemoInstrument,
  DEFAULT_DEMO_CONFIG,
} from '../demoInstrument';

describe('calculateDemoInstrument', () => {
  test('computes deterministic crossover month and totals at 36m and 48m', () => {
    const res36 = calculateDemoInstrument(DEFAULT_DEMO_CONFIG);
    expect(res36.series).toHaveLength(61);
    expect(res36.crossoverMonth).toBe(23);
    expect(res36.totalA).toBe(102800);
    expect(res36.totalB).toBe(87400);
    expect(res36.leader).toBe('Option B');
    expect(res36.margin).toBe(15400);

    const res48 = calculateDemoInstrument({
      ...DEFAULT_DEMO_CONFIG,
      horizonMonths: 48,
    });
    expect(res48.totalA).toBe(124400);
    expect(res48.totalB).toBe(95200);
    expect(res48.leader).toBe('Option B');
    expect(res48.margin).toBe(29200);
  });

  test('reports Option A leading before crossover month', () => {
    const res12 = calculateDemoInstrument({
      ...DEFAULT_DEMO_CONFIG,
      horizonMonths: 12,
    });
    expect(res12.leader).toBe('Option A');
    expect(res12.totalA).toBe(59600);
    expect(res12.totalB).toBe(71800);
    expect(res12.margin).toBe(12200);
  });

  test('returns null crossover when lines never cross within maxMonths', () => {
    const noCross = calculateDemoInstrument({
      initialA: 30000,
      monthlyUpkeepA: 500,
      initialB: 50000,
      monthlyUpkeepB: 800,
      horizonMonths: 36,
      maxMonths: 60,
    });
    expect(noCross.crossoverMonth).toBeNull();
    expect(noCross.leader).toBe('Option A');
  });

  test('recalculates crossover when Option A monthly upkeep changes', () => {
    const lowUpkeep = calculateDemoInstrument({
      ...DEFAULT_DEMO_CONFIG,
      monthlyUpkeepA: 1100,
    });
    // (64000 - 38000) / (1100 - 650) = 57.78 -> ceil 58
    expect(lowUpkeep.crossoverMonth).toBe(58);

    const highUpkeep = calculateDemoInstrument({
      ...DEFAULT_DEMO_CONFIG,
      monthlyUpkeepA: 2600,
    });
    // (64000 - 38000) / (2600 - 650) = 13.33 -> ceil 14
    expect(highUpkeep.crossoverMonth).toBe(14);
  });
});
