import { diagnoseBaseline } from '../decisionTwin/baseline';
import { formatMoney } from '../format';
import { round2 } from '../validate';
import { aggregateLifeMapCashFlow } from './aggregation';
import { detectLifeMapCollisions } from './collisions';
import { resolveDependenciesAndDeduplicate } from './dependencies';
import { computeLifeMapRunway } from './runway';
import {
  LifeMapPortfolioResult,
  LifeMapScenarioComparison,
  LifeMapScenarioPreset,
  LifeMapSources,
  LifeMapWorkspace,
} from './types';

function applyScenarioOverrides(
  workspace: LifeMapWorkspace,
  preset: LifeMapScenarioPreset,
): LifeMapWorkspace {
  return {
    ...workspace,
    entries: workspace.entries.map((entry) => {
      const ov = preset.overrides[entry.id];
      if (!ov) return entry;
      return {
        ...entry,
        status: ov.status ?? entry.status,
        startMonth: ov.startMonth ?? entry.startMonth,
      };
    }),
  };
}

export function buildDefaultPortfolioScenarios(
  workspace: LifeMapWorkspace,
): LifeMapScenarioPreset[] {
  const firstPlanned = workspace.entries.find(
    (e) => e.status === 'planned' || e.status === 'active',
  );
  const secondOrFirst = workspace.entries[1] ?? firstPlanned;

  const delayOverrides: LifeMapScenarioPreset['overrides'] = {};
  if (firstPlanned) {
    delayOverrides[firstPlanned.id] = {
      status: 'delayed',
      startMonth: Math.min(
        workspace.horizonYears * 12,
        firstPlanned.startMonth + 6,
      ),
    };
  }

  const cancelOverrides: LifeMapScenarioPreset['overrides'] = {};
  if (secondOrFirst) {
    cancelOverrides[secondOrFirst.id] = { status: 'cancelled' };
  }

  return [
    { id: 'all-planned', name: 'All Planned', overrides: {} },
    {
      id: 'delay-one',
      name: firstPlanned ? `Delay ${firstPlanned.title} (+6 mo)` : 'Delay First (+6 mo)',
      overrides: delayOverrides,
    },
    {
      id: 'cancel-one',
      name: secondOrFirst ? `Cancel ${secondOrFirst.title}` : 'Cancel One Decision',
      overrides: cancelOverrides,
    },
  ];
}

export function evaluateLifeMapPortfolio(
  workspace: LifeMapWorkspace,
  sources: LifeMapSources,
): LifeMapPortfolioResult {
  const diagnostics = diagnoseBaseline(workspace.baseline);
  const { dependencyIssues } = resolveDependenciesAndDeduplicate(
    workspace.entries,
    sources,
  );
  const agg = aggregateLifeMapCashFlow(workspace, sources);
  const runway = computeLifeMapRunway(
    agg.points,
    workspace.baseline.currentSavings,
    diagnostics.canProjectSavings,
  );
  const collisions = detectLifeMapCollisions(workspace, sources, agg);

  const scenariosToRun =
    workspace.scenarios.length >= 3
      ? workspace.scenarios
      : buildDefaultPortfolioScenarios(workspace);

  const scenarioComparisons: LifeMapScenarioComparison[] = scenariosToRun.map(
    (sc) => {
      const overridden = applyScenarioOverrides(workspace, sc);
      const scAgg = aggregateLifeMapCashFlow(overridden, sources);
      const scRunway = computeLifeMapRunway(
        scAgg.points,
        overridden.baseline.currentSavings,
        diagnostics.canProjectSavings,
      );
      const scCollisions = detectLifeMapCollisions(overridden, sources, scAgg);
      const lastPt = scAgg.points[scAgg.points.length - 1];
      return {
        id: sc.id,
        name: sc.name,
        endingSavingsBalance: lastPt?.savingsBalance ?? null,
        averageMonthlyNetCashFlow: scRunway.averageMonthlyNetCashFlow,
        endingNetPosition: lastPt?.netFinancialPosition ?? null,
        collisionCount: scCollisions.length,
        depletionMonth: scRunway.depletionMonth,
      };
    },
  );

  const sharedAssumptions = [
    `Portfolio currency: ${workspace.currency} over ${workspace.horizonYears * 12} months.`,
    `Single shared baseline (income growth ${workspace.baseline.expectedIncomeGrowthPct ?? 0}%, expense growth ${workspace.baseline.expectedExpenseGrowthPct ?? 0}%).`,
    'Asset purchases are tracked in net position rather than permanent wealth loss.',
  ];

  const conflictingAssumptions: string[] = [
    ...agg.currencyErrors,
    ...dependencyIssues.map((d) => d.reason),
  ];

  return {
    diagnostics,
    points: agg.points,
    runway,
    collisions,
    dependencyIssues,
    skippedDoubleCountedTitles: agg.skippedDoubleCountedTitles,
    currencyErrors: agg.currencyErrors,
    sharedAssumptions,
    conflictingAssumptions,
    scenarioComparisons,
  };
}

export function exportLifeMapSummaryText(
  workspace: LifeMapWorkspace,
  result: LifeMapPortfolioResult,
  locale: string,
): string {
  const lines: string[] = [
    `TRUEDEAL LIFEMAP PORTFOLIO — ${workspace.title}`,
    `Horizon: ${workspace.horizonYears} years | Currency: ${workspace.currency}`,
    '',
    `INCLUDED DECISIONS (${workspace.entries.length})`,
    ...workspace.entries.map(
      (e) => `- ${e.title} [${e.status.toUpperCase()}, starts Mo ${e.startMonth}]`,
    ),
    '',
    'SAVINGS RUNWAY',
    `- ${result.runway.summary}`,
    '',
    `DETECTED COLLISIONS (${result.collisions.length})`,
    ...(result.collisions.length > 0
      ? result.collisions.map(
          (c) =>
            `- [Mo ${c.month}] ${c.title}: ${c.explanation}${c.delaySuggestion ? ` (${c.delaySuggestion})` : ''}`,
        )
      : ['- No financial collisions detected.']),
    '',
    'PORTFOLIO SCENARIOS',
    ...result.scenarioComparisons.map(
      (s) =>
        `- ${s.name}: Ending Savings ${s.endingSavingsBalance !== null ? formatMoney(s.endingSavingsBalance, workspace.currency, locale) : 'Omitted'} | Avg Monthly Net ${s.averageMonthlyNetCashFlow !== null ? formatMoney(s.averageMonthlyNetCashFlow, workspace.currency, locale) : 'Omitted'} | Collisions: ${round2(s.collisionCount)}`,
    ),
  ];
  return lines.join('\n');
}
