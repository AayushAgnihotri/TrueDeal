/// <reference types="jest" />
import {
  clamp01,
  clampSpotlight,
  mapElementPassProgress,
  mapScrollProgress,
  resolveReducedMotionDefault,
} from '../easing';

describe('Phase 15 shared motion helpers', () => {
  test('maps scroll progress cleanly within [0, 1]', () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.42)).toBe(0.42);
    expect(clamp01(1.8)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);

    // Tall 300vh pinned container (3000px) in 1000px viewport => 2000px scrollable
    expect(mapScrollProgress(200, 3000, 1000)).toBe(0);
    expect(mapScrollProgress(-1000, 3000, 1000)).toBe(0.5);
    expect(mapScrollProgress(-2500, 3000, 1000)).toBe(1);

    expect(mapElementPassProgress(1000, 500, 1000)).toBe(0);
    expect(mapElementPassProgress(-500, 500, 1000)).toBe(1);
  });

  test('defaults reduced motion to true when preference is unknown', () => {
    expect(resolveReducedMotionDefault(undefined)).toBe(true);
    expect(resolveReducedMotionDefault(null)).toBe(true);
    expect(resolveReducedMotionDefault(false)).toBe(false);
    expect(resolveReducedMotionDefault(true)).toBe(true);
  });

  test('clamps pointer spotlight coordinates within container bounds', () => {
    expect(clampSpotlight(-20, 500, 200, 400)).toEqual({
      px: 0,
      py: 400,
      nx: -1,
      ny: 1,
    });
    expect(clampSpotlight(100, 200, 200, 400)).toEqual({
      px: 100,
      py: 200,
      nx: 0,
      ny: 0,
    });
  });
});
