import { round2 } from '../validate';
import { aggregateLifeMapCashFlow, AggregationOutput } from './aggregation';
import {
  LifeMapCollision,
  LifeMapSources,
  LifeMapWorkspace,
} from './types';

function testIfDelayHelps(
  workspace: LifeMapWorkspace,
  sources: LifeMapSources,
  entryIdToDelay: string,
  targetMonth: number,
  originalNetAtMonth: number,
): { helps: boolean; suggestion?: string } {
  const target = workspace.entries.find((e) => e.id === entryIdToDelay);
  if (!target) return { helps: false };

  const delayedWorkspace: LifeMapWorkspace = {
    ...workspace,
    entries: workspace.entries.map((e) =>
      e.id === entryIdToDelay
        ? { ...e, startMonth: Math.min(workspace.horizonYears * 12, e.startMonth + 6) }
        : e,
    ),
  };
  const delayedAgg = aggregateLifeMapCashFlow(delayedWorkspace, sources);
  const delayedPt = delayedAgg.points[targetMonth - 1];
  const delayedNet = delayedPt?.netCashFlow ?? originalNetAtMonth;

  if (delayedNet > originalNetAtMonth + 1) {
    return {
      helps: true,
      suggestion: `Delaying "${target.title}" by 6 months improves month ${targetMonth} net cash flow by ${round2(delayedNet - originalNetAtMonth).toFixed(0)}.`,
    };
  }
  return { helps: false };
}

/**
 * Detects traceable financial collisions from aggregated monthly flows.
 */
export function detectLifeMapCollisions(
  workspace: LifeMapWorkspace,
  sources: LifeMapSources,
  agg: AggregationOutput,
): LifeMapCollision[] {
  const collisions: LifeMapCollision[] = [];

  // 1. Multiple decisions starting in the exact same month with financial outflows
  const startsByMonth = new Map<number, typeof workspace.entries>();
  for (const entry of workspace.entries) {
    if (entry.status === 'rejected' || entry.status === 'cancelled') continue;
    const list = startsByMonth.get(entry.startMonth) ?? [];
    list.push(entry);
    startsByMonth.set(entry.startMonth, list);
  }

  for (const [month, entries] of startsByMonth.entries()) {
    if (entries.length >= 2) {
      const flows = agg.perMonthEntryFlows[month] ?? [];
      const impact = round2(
        flows.reduce(
          (s, f) => s + f.recurringOutflow + f.oneTimeOutflow + f.assetPurchaseOutflow,
          0,
        ),
      );
      if (impact > 0) {
        const delayCheck = testIfDelayHelps(
          workspace,
          sources,
          entries[entries.length - 1].id,
          month,
          agg.points[month - 1]?.netCashFlow ?? 0,
        );
        collisions.push({
          id: `same-month-${month}`,
          type: 'same_month_commitments',
          severity: 'warning',
          month,
          title: `${entries.length} decisions activate in Month ${month}`,
          explanation: `${entries.map((e) => e.title).join(' & ')} start simultaneously in month ${month}, creating a combined ${impact.toFixed(0)} outflow spike.`,
          contributingEntryIds: entries.map((e) => e.id),
          contributingTitles: entries.map((e) => e.title),
          financialImpact: impact,
          causingAssumptions: [`Simultaneous startMonth = ${month}`],
          delayHelps: delayCheck.helps,
          delaySuggestion: delayCheck.suggestion,
        });
      }
    }
  }

  // 2. First monthly deficit & first savings shortfall
  let recordedDeficit = false;
  let recordedShortfall = false;

  for (const pt of agg.points) {
    const flows = agg.perMonthEntryFlows[pt.month] ?? [];
    const activeIds = flows.map((f) => f.entryId);
    const activeTitles = flows.map((f) => f.entryTitle);

    if (!recordedDeficit && pt.netCashFlow !== null && pt.netCashFlow < 0 && flows.length > 0) {
      recordedDeficit = true;
      const topOutflow = [...flows].sort(
        (a, b) =>
          b.recurringOutflow +
          b.oneTimeOutflow +
          b.assetPurchaseOutflow -
          (a.recurringOutflow + a.oneTimeOutflow + a.assetPurchaseOutflow),
      )[0];
      const delayCheck = topOutflow
        ? testIfDelayHelps(
            workspace,
            sources,
            topOutflow.entryId,
            pt.month,
            pt.netCashFlow,
          )
        : { helps: false };

      collisions.push({
        id: `deficit-${pt.month}`,
        type: 'monthly_deficit',
        severity: 'critical',
        month: pt.month,
        title: `Monthly cash-flow deficit in Month ${pt.month}`,
        explanation: `Combined expenses and commitments exceed income by ${Math.abs(pt.netCashFlow).toFixed(0)} in month ${pt.month}.`,
        contributingEntryIds: activeIds,
        contributingTitles: activeTitles,
        financialImpact: round2(Math.abs(pt.netCashFlow)),
        causingAssumptions: [
          `Income (${pt.income?.toFixed(0) ?? '—'}) < Total outflows + debt`,
        ],
        delayHelps: delayCheck.helps,
        delaySuggestion: delayCheck.suggestion,
      });
    }

    if (!recordedShortfall && pt.savingsBalance !== null && pt.savingsBalance < 0) {
      recordedShortfall = true;
      collisions.push({
        id: `shortfall-${pt.month}`,
        type: 'savings_shortfall',
        severity: 'critical',
        month: pt.month,
        title: `Savings shortfall in Month ${pt.month}`,
        explanation: `Cumulative commitments drive projected savings to ${pt.savingsBalance.toFixed(0)} in month ${pt.month}.`,
        contributingEntryIds: activeIds,
        contributingTitles: activeTitles,
        financialImpact: round2(Math.abs(pt.savingsBalance)),
        causingAssumptions: [
          `Starting savings ${workspace.baseline.currentSavings ?? 0} exhausted by cumulative deficits`,
        ],
        delayHelps: true,
        delaySuggestion:
          activeTitles.length > 0
            ? `Staggering ${activeTitles[activeTitles.length - 1]} reduces peak drawdown.`
            : undefined,
      });
    }
  }

  return collisions;
}
