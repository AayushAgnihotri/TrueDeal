import { round2 } from '../validate';
import {
  DecisionFlipPoint,
  DecisionWorkspace,
  EvaluatedAlternative,
  NormalizedCriterion,
} from './types';

/**
 * Computes deterministic financial and priority flip points between the top alternatives.
 * Never fabricates a break-even point when data is missing or slopes are invalid.
 */
export function computeDecisionFlipPoints(
  workspace: DecisionWorkspace,
  evaluated: EvaluatedAlternative[],
  normalizedCriteria: NormalizedCriterion[],
): DecisionFlipPoint[] {
  const flipPoints: DecisionFlipPoint[] = [];
  if (evaluated.length < 2) {
    flipPoints.push({
      id: 'need-two',
      title: 'Add a second alternative',
      metric: 'Comparison',
      valid: false,
      thresholdValue: null,
      unit: 'none',
      reasoning: '',
      uncomputableReason:
        'At least two alternatives are required to compute a decision flip point.',
    });
    return flipPoints;
  }

  const months = Math.max(1, Math.round(workspace.horizonMonths));
  const knownFinancial = [...evaluated]
    .filter((a) => a.financialKnown && a.netFinancialCost !== null)
    .sort((x, y) => (x.netFinancialCost ?? 0) - (y.netFinancialCost ?? 0));

  if (knownFinancial.length < 2) {
    flipPoints.push({
      id: 'financial-missing',
      title: 'Financial flip point unavailable',
      metric: 'Net financial cost',
      valid: false,
      thresholdValue: null,
      unit: 'none',
      reasoning: '',
      uncomputableReason:
        'Complete financial inputs on at least two alternatives to compute exact financial break-even thresholds.',
    });
  } else {
    const finLeader = knownFinancial[0];
    const finRunnerUp = knownFinancial[1];
    const gapTotal = round2(
      (finRunnerUp.netFinancialCost ?? 0) - (finLeader.netFinancialCost ?? 0),
    );
    const runnerInput = workspace.alternatives.find(
      (a) => a.id === finRunnerUp.id,
    );

    if (gapTotal < 0.01) {
      flipPoints.push({
        id: 'financial-tie',
        title: 'Financial parity',
        metric: 'Net financial cost',
        valid: false,
        thresholdValue: null,
        unit: 'none',
        reasoning: `${finLeader.name} and ${finRunnerUp.name} currently have identical net financial cost over ${months} months.`,
        uncomputableReason: 'Already at financial break-even.',
      });
    } else if (runnerInput) {
      // 1. Monthly benefit / income threshold for runner-up to match leader
      if (runnerInput.expectedMonthlyBenefit !== undefined) {
        const neededMonthlyBenefit = round2(
          runnerInput.expectedMonthlyBenefit + gapTotal / months,
        );
        flipPoints.push({
          id: 'fin-monthly-benefit',
          title: `Monthly benefit flip for ${finRunnerUp.name}`,
          metric: 'Expected monthly benefit',
          valid: true,
          thresholdValue: neededMonthlyBenefit,
          unit: 'money_per_month',
          reasoning: `${finRunnerUp.name} trails ${finLeader.name} by ${gapTotal.toFixed(0)} over ${months} months. If ${finRunnerUp.name}'s monthly benefit rises to ${neededMonthlyBenefit.toFixed(2)}/mo, it matches ${finLeader.name} financially.`,
        });
      }

      // 2. Recurring monthly cost threshold for runner-up (or leader)
      if (runnerInput.recurringMonthlyCost !== undefined) {
        const maxMonthlyCost = round2(
          runnerInput.recurringMonthlyCost - gapTotal / months,
        );
        if (maxMonthlyCost >= 0) {
          flipPoints.push({
            id: 'fin-monthly-cost',
            title: `Monthly cost flip for ${finRunnerUp.name}`,
            metric: 'Recurring monthly cost',
            valid: true,
            thresholdValue: maxMonthlyCost,
            unit: 'money_per_month',
            reasoning: `If ${finRunnerUp.name}'s recurring cost drops from ${runnerInput.recurringMonthlyCost.toFixed(2)}/mo to ${maxMonthlyCost.toFixed(2)}/mo, it catches ${finLeader.name} over ${months} months.`,
          });
        } else {
          flipPoints.push({
            id: 'fin-monthly-cost-impossible',
            title: `Monthly cost cannot flip ${finRunnerUp.name}`,
            metric: 'Recurring monthly cost',
            valid: false,
            thresholdValue: null,
            unit: 'none',
            reasoning: '',
            uncomputableReason: `Even at 0/mo recurring cost, ${finRunnerUp.name}'s upfront gap exceeds ${finLeader.name} over ${months} months.`,
          });
        }
      }

      // 3. Initial cost threshold for runner-up
      if (runnerInput.initialCost !== undefined) {
        const maxInitialCost = round2(runnerInput.initialCost - gapTotal);
        if (maxInitialCost >= 0) {
          flipPoints.push({
            id: 'fin-initial-cost',
            title: `Initial cost flip for ${finRunnerUp.name}`,
            metric: 'Initial cost',
            valid: true,
            thresholdValue: maxInitialCost,
            unit: 'money',
            reasoning: `If ${finRunnerUp.name}'s initial cost is reduced from ${runnerInput.initialCost.toFixed(2)} to ${maxInitialCost.toFixed(2)}, it reaches financial parity with ${finLeader.name}.`,
          });
        }
      }
    }
  }

  // 4. Priority weight flip point on preference score
  const knownPref = [...evaluated]
    .filter((a) => a.preferenceScore !== null)
    .sort((x, y) => (y.preferenceScore ?? 0) - (x.preferenceScore ?? 0));

  if (knownPref.length >= 2) {
    const prefLeader = knownPref[0];
    const prefRunnerUp = knownPref[1];
    const scoreGap = round2(
      (prefLeader.preferenceScore ?? 0) - (prefRunnerUp.preferenceScore ?? 0),
    );

    if (scoreGap >= 0.5) {
      // Find the criterion where runner-up beats leader by the largest raw score margin
      let bestCrit: {
        label: string;
        currentWeightPct: number;
        runnerMargin: number;
      } | null = null;

      for (const crit of normalizedCriteria) {
        const leaderItem = prefLeader.criterionBreakdown.find(
          (b) => b.criterionId === crit.id,
        );
        const runnerItem = prefRunnerUp.criterionBreakdown.find(
          (b) => b.criterionId === crit.id,
        );
        if (
          leaderItem &&
          runnerItem &&
          leaderItem.rawScore !== null &&
          runnerItem.rawScore !== null
        ) {
          const margin = runnerItem.rawScore - leaderItem.rawScore;
          if (margin > 0 && (!bestCrit || margin > bestCrit.runnerMargin)) {
            bestCrit = {
              label: crit.label,
              currentWeightPct: crit.weightPct,
              runnerMargin: margin,
            };
          }
        }
      }

      if (bestCrit) {
        // Approximate additional normalized weight needed: deltaW * margin >= scoreGap
        const neededDeltaPct = round2((scoreGap / bestCrit.runnerMargin) * 100);
        const targetWeightPct = round2(
          Math.min(100, bestCrit.currentWeightPct + neededDeltaPct),
        );
        if (bestCrit.currentWeightPct + neededDeltaPct <= 100) {
          flipPoints.push({
            id: 'priority-flip',
            title: `Priority weight flip (${bestCrit.label})`,
            metric: `${bestCrit.label} weight`,
            valid: true,
            thresholdValue: targetWeightPct,
            unit: 'percent_weight',
            reasoning: `${prefRunnerUp.name} outperforms ${prefLeader.name} on ${bestCrit.label} by ${round2(bestCrit.runnerMargin)} pts. Raising ${bestCrit.label}'s weight toward ~${targetWeightPct}% shifts the preference lead to ${prefRunnerUp.name}.`,
          });
        }
      }
    }
  }

  return flipPoints;
}
