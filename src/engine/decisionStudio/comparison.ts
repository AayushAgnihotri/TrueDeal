import { formatMoney } from '../format';
import { round2 } from '../validate';
import { evaluateStudioAlternatives } from './evaluate';
import { computeDecisionFlipPoints } from './flipPoints';
import {
  DecisionWorkspace,
  ScenarioOutcome,
  StudioEvaluationResult,
} from './types';

/**
 * Runs the complete Decision Studio evaluation:
 * - Separate financial vs. preference-based evaluation
 * - Explicit missing/uncertain data tracking
 * - Deterministic decision flip-point analysis
 * - Best / Expected / Worst scenario simulation & sensitivity check
 */
export function evaluateDecisionWorkspace(
  workspace: DecisionWorkspace,
): StudioEvaluationResult {
  const expectedEval = evaluateStudioAlternatives(
    workspace,
    workspace.scenarios.expected,
  );

  const bestEval = evaluateStudioAlternatives(
    workspace,
    workspace.scenarios.best,
  );
  const worstEval = evaluateStudioAlternatives(
    workspace,
    workspace.scenarios.worst,
  );

  const scenarios: ScenarioOutcome[] = [
    {
      key: 'best',
      label: 'Best Case',
      financialLeaderId: bestEval.financialLeaderId,
      preferenceLeaderId: bestEval.preferenceLeaderId,
      outcomes: bestEval.alternatives.map((a) => ({
        alternativeId: a.id,
        name: a.name,
        netFinancialCost: a.netFinancialCost,
        preferenceScore: a.preferenceScore,
      })),
    },
    {
      key: 'expected',
      label: 'Expected Case',
      financialLeaderId: expectedEval.financialLeaderId,
      preferenceLeaderId: expectedEval.preferenceLeaderId,
      outcomes: expectedEval.alternatives.map((a) => ({
        alternativeId: a.id,
        name: a.name,
        netFinancialCost: a.netFinancialCost,
        preferenceScore: a.preferenceScore,
      })),
    },
    {
      key: 'worst',
      label: 'Worst Case',
      financialLeaderId: worstEval.financialLeaderId,
      preferenceLeaderId: worstEval.preferenceLeaderId,
      outcomes: worstEval.alternatives.map((a) => ({
        alternativeId: a.id,
        name: a.name,
        netFinancialCost: a.netFinancialCost,
        preferenceScore: a.preferenceScore,
      })),
    },
  ];

  const finLeaders = new Set(
    scenarios.map((s) => s.financialLeaderId).filter(Boolean),
  );
  const prefLeaders = new Set(
    scenarios.map((s) => s.preferenceLeaderId).filter(Boolean),
  );

  const financialChangesAcrossScenarios = finLeaders.size > 1;
  const preferenceChangesAcrossScenarios = prefLeaders.size > 1;

  // Sensitivity check across cost, benefit, and time assumptions
  const baseFinTotal = expectedEval.alternatives.reduce(
    (sum, a) => sum + (a.netFinancialCost ?? 0),
    0,
  );
  const costShock = evaluateStudioAlternatives(workspace, {
    ...workspace.scenarios.expected,
    costMultiplier: workspace.scenarios.expected.costMultiplier * 1.25,
  }).alternatives.reduce((sum, a) => sum + (a.netFinancialCost ?? 0), 0);
  const benefitShock = evaluateStudioAlternatives(workspace, {
    ...workspace.scenarios.expected,
    benefitMultiplier: workspace.scenarios.expected.benefitMultiplier * 0.75,
  }).alternatives.reduce((sum, a) => sum + (a.netFinancialCost ?? 0), 0);

  const costDelta = Math.abs(costShock - baseFinTotal);
  const benefitDelta = Math.abs(benefitShock - baseFinTotal);
  const mostSensitiveAssumption =
    costDelta >= benefitDelta
      ? 'Costs (initial + recurring expenses)'
      : 'Expected monthly financial benefit';

  const flipPoints = computeDecisionFlipPoints(
    workspace,
    expectedEval.alternatives,
    expectedEval.normalizedCriteria,
  );

  // Collect key trade-offs, assumptions, and uncertainties
  const keyTradeOffs: string[] = [];
  const leadersDiffer =
    expectedEval.financialLeaderId !== null &&
    expectedEval.preferenceLeaderId !== null &&
    expectedEval.financialLeaderId !== expectedEval.preferenceLeaderId;

  if (leadersDiffer) {
    const finName =
      expectedEval.alternatives.find(
        (a) => a.id === expectedEval.financialLeaderId,
      )?.name ?? 'Financial leader';
    const prefName =
      expectedEval.alternatives.find(
        (a) => a.id === expectedEval.preferenceLeaderId,
      )?.name ?? 'Preference leader';
    keyTradeOffs.push(
      `${finName} leads purely on net financial cost, while ${prefName} leads under your weighted priorities.`,
    );
  }

  const uncertainties: string[] = [];
  for (const alt of expectedEval.alternatives) {
    if (!alt.financialKnown) {
      uncertainties.push(
        `${alt.name}: financial impact incomplete (missing ${alt.missingFinancialFields.join(', ') || 'financial inputs'}).`,
      );
    }
    if (alt.missingCriteria.length > 0) {
      uncertainties.push(
        `${alt.name}: missing ${alt.missingCriteria.join(', ')} (${alt.knownCriteriaCoveragePct}% weight coverage).`,
      );
    }
  }

  const assumptions = [
    `Evaluation horizon: ${workspace.horizonMonths} months (${round2(workspace.horizonMonths / 12)} years).`,
    `Best scenario: ${round2(workspace.scenarios.best.costMultiplier * 100)}% costs, ${round2(workspace.scenarios.best.benefitMultiplier * 100)}% benefits.`,
    `Worst scenario: ${round2(workspace.scenarios.worst.costMultiplier * 100)}% costs, ${round2(workspace.scenarios.worst.benefitMultiplier * 100)}% benefits.`,
    'Financial calculations and weighted preference scores are kept strictly separate.',
  ];

  return {
    normalizedCriteria: expectedEval.normalizedCriteria,
    weightWarnings: expectedEval.weightWarnings,
    alternatives: expectedEval.alternatives,
    financialLeaderId: expectedEval.financialLeaderId,
    preferenceLeaderId: expectedEval.preferenceLeaderId,
    leadersDiffer,
    keyTradeOffs,
    assumptions,
    uncertainties,
    flipPoints,
    scenarios,
    preferenceChangesAcrossScenarios,
    financialChangesAcrossScenarios,
    mostSensitiveAssumption,
  };
}

/**
 * Generates a factual, shareable Decision Brief from deterministic engine results.
 */
export function generateDecisionBrief(
  workspace: DecisionWorkspace,
  evaluation: StudioEvaluationResult,
  currency: string,
  locale: string,
): string {
  const prefLeader = evaluation.alternatives.find(
    (a) => a.id === evaluation.preferenceLeaderId,
  );
  const finLeader = evaluation.alternatives.find(
    (a) => a.id === evaluation.financialLeaderId,
  );

  const lines: string[] = [
    `TRUEDEAL DECISION BRIEF — ${workspace.title}`,
    `Category: ${workspace.category.toUpperCase()} | Horizon: ${workspace.horizonMonths} months`,
    workspace.objective ? `Objective: ${workspace.objective}` : '',
    workspace.deadline ? `Deadline: ${workspace.deadline}` : '',
    '',
    '1. PRIORITIES & WEIGHTS',
    ...evaluation.normalizedCriteria.map(
      (c) => `- ${c.label}: ${c.weightPct}%`,
    ),
    '',
    '2. ALTERNATIVES & FINANCIAL COMPARISON',
    ...evaluation.alternatives.map((a) => {
      const finText =
        a.financialKnown && a.netFinancialCost !== null
          ? `Net cost ${formatMoney(a.netFinancialCost, currency, locale)} (${formatMoney(a.monthlyNetCost, currency, locale)}/mo)`
          : 'Financials incomplete';
      const prefText =
        a.preferenceScore !== null
          ? `Preference score ${a.preferenceScore}/100 (${a.knownCriteriaCoveragePct}% data coverage)`
          : 'Preference score unavailable';
      return `- ${a.name}: ${finText} | ${prefText} | Risk: ${a.riskIndicator}`;
    }),
    '',
    '3. KEY TRADE-OFFS & SUPPORTING REASONS',
    ...(evaluation.keyTradeOffs.length > 0
      ? evaluation.keyTradeOffs.map((t) => `- ${t}`)
      : ['- Financial and preference rankings align.']),
    ...(prefLeader && prefLeader.topDrivers.length > 0
      ? [`- Top drivers for ${prefLeader.name}: ${prefLeader.topDrivers.join('; ')}`]
      : []),
    ...(finLeader
      ? [`- Lowest net financial cost: ${finLeader.name}`]
      : []),
    '',
    '4. DECISION FLIP POINTS',
    ...evaluation.flipPoints.map((fp) =>
      fp.valid
        ? `- ${fp.title}: ${fp.reasoning}`
        : `- ${fp.title}: ${fp.uncomputableReason ?? fp.reasoning}`,
    ),
    '',
    '5. SCENARIO SIMULATION (BEST / EXPECTED / WORST)',
    ...evaluation.scenarios.map((s) => {
      const leaderName =
        evaluation.alternatives.find((a) => a.id === s.preferenceLeaderId)
          ?.name ?? 'N/A';
      return `- ${s.label}: Preference leader = ${leaderName}`;
    }),
    `- Most sensitive assumption: ${evaluation.mostSensitiveAssumption}`,
    '',
    '6. ASSUMPTIONS & UNCERTAINTIES',
    ...evaluation.assumptions.map((a) => `- ${a}`),
    ...(evaluation.uncertainties.length > 0
      ? evaluation.uncertainties.map((u) => `- Uncertainty: ${u}`)
      : ['- All core fields provided.']),
    '',
    'Generated deterministically by TrueDeal Decision Studio (offline, private).',
  ];

  return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
}
