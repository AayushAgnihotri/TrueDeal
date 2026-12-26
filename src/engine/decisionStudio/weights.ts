import { round2 } from '../validate';
import { NormalizedCriterion, StudioCriterion } from './types';

export interface WeightNormalizationResult {
  normalized: NormalizedCriterion[];
  totalRawWeight: number;
  warnings: string[];
}

/**
 * Normalizes user-assigned criterion weights so they sum to 1.0 (100%).
 * If all weights are zero or invalid, distributes weights equally and emits a warning.
 */
export function normalizeWeights(
  criteria: StudioCriterion[],
): WeightNormalizationResult {
  const warnings: string[] = [];
  if (criteria.length === 0) {
    return { normalized: [], totalRawWeight: 0, warnings: ['No criteria defined.'] };
  }

  const sanitized = criteria.map((c) => ({
    ...c,
    weight: Number.isFinite(c.weight) && c.weight > 0 ? c.weight : 0,
  }));

  const totalRawWeight = round2(
    sanitized.reduce((acc, c) => acc + c.weight, 0),
  );

  if (totalRawWeight <= 0) {
    warnings.push(
      'All criterion weights were 0; equal weights were applied temporarily for evaluation.',
    );
    const equalWeight = 1 / sanitized.length;
    const equalPct = round2(equalWeight * 100);
    return {
      normalized: sanitized.map((c) => ({
        ...c,
        normalizedWeight: equalWeight,
        weightPct: equalPct,
      })),
      totalRawWeight: 0,
      warnings,
    };
  }

  const normalized: NormalizedCriterion[] = sanitized.map((c) => {
    const w = c.weight / totalRawWeight;
    return {
      ...c,
      normalizedWeight: w,
      weightPct: round2(w * 100),
    };
  });

  return { normalized, totalRawWeight, warnings };
}
