/// <reference types="jest" />

import {
  canUseFeature,
  getLockedFeatures,
  verifyPlusPassKey,
} from '../entitlements';

describe('TrueDeal Plus Entitlements', () => {
  it('allows free features on free plan and locks plus features', () => {
    expect(canUseFeature('free', 'all_calculators')).toBe(true);
    expect(canUseFeature('free', 'decision_scanner')).toBe(true);
    expect(canUseFeature('free', 'json_backup')).toBe(true);
    expect(canUseFeature('free', 'csv_export')).toBe(false);
    expect(canUseFeature('free', 'ai_explain')).toBe(false);
    expect(getLockedFeatures('free')).toEqual([
      'csv_export',
      'ai_explain',
      'cloud_sync',
      'creator_cards',
    ]);
  });

  it('unlocks all features on plus plan', () => {
    expect(canUseFeature('plus', 'csv_export')).toBe(true);
    expect(canUseFeature('plus', 'cloud_sync')).toBe(true);
    expect(getLockedFeatures('plus')).toEqual([]);
  });

  it('validates TDPLUS pass keys deterministically', () => {
    // 'TDPLUS-AAAA-AAAB' => 7*'A'(65) + 'B'(66) = 455 + 66 = 521 (not % 7)
    // 'TDPLUS-AAAA-AAAA' => 8*'A'(65) = 520 (not % 7)
    // 'TDPLUS-AAAA-AAAG' => 7*65 + 71 = 526 (not % 7)
    // 'TDPLUS-BBBB-BBBF' => 7*66 + 70 = 532 (532 / 7 = 76) -> valid!
    expect(verifyPlusPassKey('TDPLUS-BBBB-BBBF')).toBe(true);
    expect(verifyPlusPassKey('tdplus-bbbb-bbbf')).toBe(true);
    expect(verifyPlusPassKey('TDPLUS-AAAA-AAAA')).toBe(false);
    expect(verifyPlusPassKey('invalid-key')).toBe(false);
  });
});
