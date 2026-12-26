import { formatMoney } from '../format';
import { round2 } from '../validate';
import { diagnoseBaseline } from './baseline';
import { projectAlternative } from './projection';
import { runTwinStressTest } from './stressTest';
import {
  AlternativeProjection,
  CrossoverAnalysis,
  TwinComparisonResult,
  TwinSimulation,
} from './types';

/**
 * Deterministic crossover analysis between the first two alternatives on cumulative cash flow.
 * Never fabricates a crossover when data is missing or no crossover occurs.
 */
export function computeTwinCrossover(
  projA: AlternativeProjection,
  projB: AlternativeProjection,
  horizonYears: number,
): CrossoverAnalysis {
  if (
    projA.endingCumulativeCashFlow === null ||
    projB.endingCumulativeCashFlow === null
  ) {
    return {
      valid: false,
      alternativeAName: projA.alternativeName,
      alternativeBName: projB.alternativeName,
      crossoverMonth: null,
      cumulativeDifferenceAtEnd: null,
      assumptions: [],
      summary: 'Crossover unavailable until baseline income and expenses are entered.',
      uncomputableReason:
        'Missing baseline income or expense data prevents cumulative cash-flow comparison.',
    };
  }

  let prevDiff: number | null = null;
  let crossoverMonth: number | null = null;

  for (let i = 0; i < projA.points.length; i++) {
    const a = projA.points[i].cumulativeCashFlow;
    const b = projB.points[i].cumulativeCashFlow;
    if (a === null || b === null) continue;
    const diff = round2(a - b);
    if (
      prevDiff !== null &&
      ((prevDiff < 0 && diff >= 0) || (prevDiff > 0 && diff <= 0))
    ) {
      crossoverMonth = projA.points[i].month;
      break;
    }
    prevDiff = diff;
  }

  const endDiff = round2(
    projA.endingCumulativeCashFlow - projB.endingCumulativeCashFlow,
  );
  const leaderName =
    endDiff >= 0 ? projA.alternativeName : projB.alternativeName;

  const summary =
    crossoverMonth !== null
      ? `Crossover at month ${crossoverMonth} (${round2(crossoverMonth / 12)} yrs); by year ${horizonYears}, ${leaderName} leads by ${Math.abs(endDiff).toFixed(0)}.`
      : `No crossover within ${horizonYears} years — ${leaderName} stays ahead by ${Math.abs(endDiff).toFixed(0)} at the end.`;

  return {
    valid: true,
    alternativeAName: projA.alternativeName,
    alternativeBName: projB.alternativeName,
    crossoverMonth,
    cumulativeDifferenceAtEnd: endDiff,
    assumptions: [
      `Evaluated over ${horizonYears * 12} months with identical baseline and life events.`,
      'Asset purchases are tracked separately in net position rather than permanent wealth loss.',
    ],
    summary,
  };
}

function pickCashFlowLeader(
  projections: AlternativeProjection[],
): string | null {
  const valid = projections.filter(
    (p) => p.endingCumulativeCashFlow !== null,
  );
  if (valid.length === 0) return null;
  const sorted = [...valid].sort(
    (x, y) =>
      (y.endingCumulativeCashFlow ?? 0) - (x.endingCumulativeCashFlow ?? 0),
  );
  return sorted[0].alternativeId;
}

export function compareTwinSimulation(
  sim: TwinSimulation,
): TwinComparisonResult {
  const diagnostics = diagnoseBaseline(sim.baseline);
  const noStress = { ...sim.stress, enabled: false };
  const baselineProjections = sim.alternatives.map((alt) =>
    projectAlternative(sim, alt, noStress),
  );

  const stressedProjections = sim.stress.enabled
    ? runTwinStressTest(sim)
    : null;

  const crossover =
    baselineProjections.length >= 2
      ? computeTwinCrossover(
          baselineProjections[0],
          baselineProjections[1],
          sim.horizonYears,
        )
      : null;

  const baselineWinnerId = pickCashFlowLeader(baselineProjections);
  const stressedWinnerId = stressedProjections
    ? pickCashFlowLeader(stressedProjections)
    : null;
  const rankingChangedUnderStress =
    baselineWinnerId !== null &&
    stressedWinnerId !== null &&
    baselineWinnerId !== stressedWinnerId;

  return {
    diagnostics,
    baselineProjections,
    stressedProjections,
    crossover,
    baselineWinnerId,
    stressedWinnerId,
    rankingChangedUnderStress,
    limitations: diagnostics.notes,
  };
}

export function exportTwinSummaryText(
  sim: TwinSimulation,
  result: TwinComparisonResult,
  currency: string,
  locale: string,
): string {
  const lines: string[] = [
    `TRUEDEAL DECISION TWIN — ${sim.title}`,
    `Horizon: ${sim.horizonYears} years (${sim.horizonYears * 12} months) | View: ${sim.granularity}`,
    '',
    'ALTERNATIVE PROJECTIONS',
    ...result.baselineProjections.map((p) => {
      const cf =
        p.endingCumulativeCashFlow !== null
          ? formatMoney(p.endingCumulativeCashFlow, currency, locale)
          : 'Unavailable';
      const sav =
        p.endingSavingsBalance !== null
          ? formatMoney(p.endingSavingsBalance, currency, locale)
          : 'Omitted';
      return `- ${p.alternativeName}: Ending Cash Flow ${cf} | Ending Savings ${sav} | Negative Months: ${p.negativeCashFlowMonths}`;
    }),
    '',
    `LIFE EVENTS (${sim.events.length})`,
    ...(sim.events.length > 0
      ? sim.events.map(
          (e) =>
            `- Month ${e.startMonth}: ${e.name} (${e.frequency}, ${e.direction} ${formatMoney(e.amount, currency, locale)})`,
        )
      : ['- No life events added.']),
    '',
    'CROSSOVER ANALYSIS',
    result.crossover ? `- ${result.crossover.summary}` : '- Single alternative only.',
  ];

  if (result.stressedProjections) {
    lines.push('', 'STRESS TEST IMPACT');
    for (const sp of result.stressedProjections) {
      const cf =
        sp.endingCumulativeCashFlow !== null
          ? formatMoney(sp.endingCumulativeCashFlow, currency, locale)
          : 'Unavailable';
      lines.push(`- ${sp.alternativeName} (Stressed): Ending Cash Flow ${cf}`);
    }
    if (result.rankingChangedUnderStress) {
      lines.push('- Warning: Preferred alternative ranking flips under stress!');
    }
  }

  return lines.join('\n');
}
