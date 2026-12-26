export type PlanTier = 'free' | 'plus';

export type TrueDealFeature =
  | 'all_calculators'
  | 'decision_scanner'
  | 'json_backup'
  | 'csv_export'
  | 'ai_explain'
  | 'cloud_sync'
  | 'creator_cards';

const FEATURE_MIN_TIER: Record<TrueDealFeature, PlanTier> = {
  all_calculators: 'free',
  decision_scanner: 'free',
  json_backup: 'free',
  csv_export: 'plus',
  ai_explain: 'plus',
  cloud_sync: 'plus',
  creator_cards: 'plus',
};

export function canUseFeature(
  plan: PlanTier,
  feature: TrueDealFeature,
): boolean {
  if (plan === 'plus') return true;
  return FEATURE_MIN_TIER[feature] === 'free';
}

export function getLockedFeatures(plan: PlanTier): TrueDealFeature[] {
  return (Object.keys(FEATURE_MIN_TIER) as TrueDealFeature[]).filter(
    (f) => !canUseFeature(plan, f),
  );
}

/**
 * Validates a TrueDeal Plus entitlement pass key of the form `TDPLUS-XXXX-XX`.
 * Used for offline/partner key restoration; real payment checkout attaches via provider SDK.
 */
export function verifyPlusPassKey(rawKey: string): boolean {
  const normalized = rawKey.trim().toUpperCase();
  const match = /^TDPLUS-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(normalized);
  if (!match) return false;
  const body = match[1] + match[2];
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    sum += body.charCodeAt(i);
  }
  return sum % 7 === 0;
}
