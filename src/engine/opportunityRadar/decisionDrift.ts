import { evaluateDecisionWorkspace } from '../decisionStudio/comparison';
import { DecisionWorkspace } from '../decisionStudio/types';
import { compareTwinSimulation } from '../decisionTwin/comparison';
import { TwinSimulation } from '../decisionTwin/types';
import { evaluateLifeMapPortfolio } from '../lifeMap/portfolio';
import { LifeMapSources, LifeMapWorkspace } from '../lifeMap/types';
import { round2 } from '../validate';
import {
  DriftReconsiderationResult,
  MonitoredDecisionItem,
  OpportunityItem,
} from './types';

export interface RadarDecisionSources extends LifeMapSources {
  lifeMaps: LifeMapWorkspace[];
}

export function evaluateDecisionDrift(
  monitored: MonitoredDecisionItem,
  sources: RadarDecisionSources,
): DriftReconsiderationResult {
  const { actuals, originalSnapshot } = monitored;
  const hasActuals =
    actuals.initialCost !== undefined ||
    actuals.recurringMonthlyCost !== undefined ||
    actuals.expectedMonthlyBenefit !== undefined;

  if (!hasActuals) {
    return {
      monitoredId: monitored.id,
      title: monitored.title,
      hasActuals: false,
      originalPreferredName: originalSnapshot.preferredName,
      recalculatedPreferredName: originalSnapshot.preferredName,
      preferenceChanged: false,
      causingAssumption: 'None updated yet',
      originalMetricValue: null,
      updatedMetricValue: null,
      deltaAmount: null,
      isMaterial: false,
      explanation: 'Enter actual observed figures to check for decision drift.',
      recommendedNextStep: 'Record actual monthly cost, benefit, or upfront spend.',
    };
  }

  // Determine primary causing assumption
  const costDelta =
    actuals.recurringMonthlyCost !== undefined &&
    originalSnapshot.recurringMonthlyCost !== undefined
      ? round2(actuals.recurringMonthlyCost - originalSnapshot.recurringMonthlyCost)
      : 0;
  const benefitDelta =
    actuals.expectedMonthlyBenefit !== undefined &&
    originalSnapshot.expectedMonthlyBenefit !== undefined
      ? round2(actuals.expectedMonthlyBenefit - originalSnapshot.expectedMonthlyBenefit)
      : 0;
  const initDelta =
    actuals.initialCost !== undefined &&
    originalSnapshot.initialCost !== undefined
      ? round2(actuals.initialCost - originalSnapshot.initialCost)
      : 0;

  let causingAssumption = 'Updated actuals';
  if (
    Math.abs(costDelta) >= Math.abs(benefitDelta) &&
    Math.abs(costDelta) >= Math.abs(initDelta) &&
    costDelta !== 0
  ) {
    causingAssumption = 'Recurring monthly cost';
  } else if (
    Math.abs(benefitDelta) >= Math.abs(initDelta) &&
    benefitDelta !== 0
  ) {
    causingAssumption = 'Expected monthly benefit';
  } else if (initDelta !== 0) {
    causingAssumption = 'Initial cost';
  }

  if (monitored.sourceKind === 'studio') {
    const studio = sources.studios.find((s) => s.id === monitored.sourceId);
    if (studio && studio.alternatives.length > 0) {
      const origEval = evaluateDecisionWorkspace(studio);
      const targetAltId =
        studio.followUp?.chosenAlternativeId ??
        origEval.preferenceLeaderId ??
        studio.alternatives[0].id;
      const origAlt = origEval.alternatives.find((a) => a.id === targetAltId);

      // Non-mutating copy with actuals applied
      const updatedStudio: DecisionWorkspace = {
        ...studio,
        alternatives: studio.alternatives.map((a) =>
          a.id === targetAltId
            ? {
                ...a,
                initialCost: actuals.initialCost ?? a.initialCost,
                recurringMonthlyCost:
                  actuals.recurringMonthlyCost ?? a.recurringMonthlyCost,
                expectedMonthlyBenefit:
                  actuals.expectedMonthlyBenefit ?? a.expectedMonthlyBenefit,
              }
            : a,
        ),
      };
      const newEval = evaluateDecisionWorkspace(updatedStudio);
      const newAlt = newEval.alternatives.find((a) => a.id === targetAltId);

      const origCost = origAlt?.netFinancialCost ?? null;
      const newCost = newAlt?.netFinancialCost ?? null;
      const deltaAmount =
        origCost !== null && newCost !== null
          ? round2(newCost - origCost)
          : null;

      const origPrefName =
        origEval.alternatives.find((a) => a.id === origEval.preferenceLeaderId)
          ?.name ?? originalSnapshot.preferredName;
      const newPrefName =
        newEval.alternatives.find((a) => a.id === newEval.preferenceLeaderId)
          ?.name;

      const preferenceChanged =
        origEval.preferenceLeaderId !== null &&
        newEval.preferenceLeaderId !== null &&
        origEval.preferenceLeaderId !== newEval.preferenceLeaderId;

      const isMaterial =
        preferenceChanged ||
        (deltaAmount !== null &&
          (Math.abs(deltaAmount) >= 100 ||
            (origCost !== null &&
              Math.abs(origCost) > 0 &&
              Math.abs(deltaAmount / origCost) >= 0.1)));

      return {
        monitoredId: monitored.id,
        title: monitored.title,
        hasActuals: true,
        originalPreferredName: origPrefName,
        recalculatedPreferredName: newPrefName,
        preferenceChanged,
        causingAssumption,
        originalMetricValue: origCost,
        updatedMetricValue: newCost,
        deltaAmount,
        isMaterial,
        explanation: preferenceChanged
          ? `Actuals shifted the preferred option from ${origPrefName ?? 'original'} to ${newPrefName ?? 'another alternative'} due to ${causingAssumption}.`
          : deltaAmount !== null
            ? `Net financial cost changed by ${deltaAmount >= 0 ? '+' : ''}${deltaAmount.toFixed(0)} due to ${causingAssumption}; ${origPrefName ?? 'original choice'} remains preferred.`
            : `Updated ${causingAssumption}; complete financial fields to quantify total delta.`,
        recommendedNextStep: preferenceChanged
          ? 'Reopen Decision Studio workspace to review alternatives and flip points.'
          : isMaterial
            ? 'Review updated cost impact in Decision Studio.'
            : 'No action needed; drift is minor.',
      };
    }
  }

  if (monitored.sourceKind === 'twin') {
    const twin = sources.twins.find((t) => t.id === monitored.sourceId);
    if (twin && twin.alternatives.length > 0) {
      const origRes = compareTwinSimulation(twin);
      const updatedTwin: TwinSimulation = {
        ...twin,
        alternatives: twin.alternatives.map((a, idx) =>
          idx === 0
            ? {
                ...a,
                initialCost: actuals.initialCost ?? a.initialCost,
                recurringMonthlyCost:
                  actuals.recurringMonthlyCost ?? a.recurringMonthlyCost,
                expectedMonthlyBenefit:
                  actuals.expectedMonthlyBenefit ?? a.expectedMonthlyBenefit,
              }
            : a,
        ),
      };
      const newRes = compareTwinSimulation(updatedTwin);
      const origEnd = origRes.baselineProjections[0]?.endingCumulativeCashFlow ?? null;
      const newEnd = newRes.baselineProjections[0]?.endingCumulativeCashFlow ?? null;
      const deltaAmount =
        origEnd !== null && newEnd !== null ? round2(newEnd - origEnd) : null;
      const preferenceChanged =
        origRes.baselineWinnerId !== null &&
        newRes.baselineWinnerId !== null &&
        origRes.baselineWinnerId !== newRes.baselineWinnerId;
      const isMaterial =
        preferenceChanged || (deltaAmount !== null && Math.abs(deltaAmount) >= 200);

      return {
        monitoredId: monitored.id,
        title: monitored.title,
        hasActuals: true,
        originalPreferredName: origRes.baselineWinnerId ?? undefined,
        recalculatedPreferredName: newRes.baselineWinnerId ?? undefined,
        preferenceChanged,
        causingAssumption,
        originalMetricValue: origEnd,
        updatedMetricValue: newEnd,
        deltaAmount,
        isMaterial,
        explanation:
          deltaAmount !== null
            ? `Ending cumulative cash flow shifted by ${deltaAmount >= 0 ? '+' : ''}${deltaAmount.toFixed(0)} due to ${causingAssumption}.`
            : `Updated ${causingAssumption} on ${monitored.title}.`,
        recommendedNextStep: isMaterial
          ? 'Reopen Decision Twin to inspect the updated trajectory.'
          : 'Continue monitoring.',
      };
    }
  }

  // Fallback for LifeMap or unlinked monitored record: direct assumption comparison
  const lifeMap = sources.lifeMaps.find((l) => l.id === monitored.sourceId);
  if (lifeMap) {
    const res = evaluateLifeMapPortfolio(lifeMap, sources);
    return {
      monitoredId: monitored.id,
      title: monitored.title,
      hasActuals: true,
      preferenceChanged: false,
      causingAssumption,
      originalMetricValue: res.runway.minimumSavingsBalance,
      updatedMetricValue: res.runway.minimumSavingsBalance,
      deltaAmount: costDelta !== 0 ? costDelta : benefitDelta,
      isMaterial: Math.abs(costDelta) >= 100 || Math.abs(benefitDelta) >= 100,
      explanation: `Updated ${causingAssumption} recorded for LifeMap portfolio (${res.collisions.length} collisions).`,
      recommendedNextStep: 'Open LifeMap to update baseline or entry start dates.',
    };
  }

  return {
    monitoredId: monitored.id,
    title: monitored.title,
    hasActuals: true,
    preferenceChanged: false,
    causingAssumption,
    originalMetricValue: originalSnapshot.recurringMonthlyCost ?? null,
    updatedMetricValue: actuals.recurringMonthlyCost ?? null,
    deltaAmount: costDelta,
    isMaterial: Math.abs(costDelta) >= 50,
    explanation: `Actuals recorded for ${monitored.title} (${causingAssumption}).`,
    recommendedNextStep: 'Review original decision.',
  };
}

export function detectDecisionDriftOpportunities(
  monitoredList: MonitoredDecisionItem[],
  sources: RadarDecisionSources,
  nowIso: string,
): OpportunityItem[] {
  const opportunities: OpportunityItem[] = [];

  for (const item of monitoredList) {
    if (item.paused) continue;
    const drift = evaluateDecisionDrift(item, sources);
    if (!drift.hasActuals || !drift.isMaterial) continue;

    const type = drift.preferenceChanged
      ? 'preference_changed'
      : item.sourceKind === 'twin'
        ? 'trajectory_changed'
        : drift.deltaAmount !== null && drift.deltaAmount > 0
          ? 'actual_exceeds_estimate'
          : 'assumptions_changed';

    opportunities.push({
      id: `opp-drift-${item.id}`,
      dedupeKey: `drift:${item.id}:${item.actuals.initialCost ?? 'x'}:${item.actuals.recurringMonthlyCost ?? 'x'}:${item.actuals.expectedMonthlyBenefit ?? 'x'}`,
      type,
      status: drift.preferenceChanged ? 'action_required' : 'new',
      title: drift.preferenceChanged
        ? `Reconsider ${item.title}: preferred option flipped`
        : `Decision drift detected on ${item.title}`,
      explanation: drift.explanation,
      triggeringObservation: `${drift.causingAssumption} updated by user`,
      previousValue:
        drift.originalMetricValue !== null
          ? drift.originalMetricValue.toFixed(0)
          : undefined,
      updatedValue:
        drift.updatedMetricValue !== null
          ? drift.updatedMetricValue.toFixed(0)
          : undefined,
      estimatedImpact:
        drift.deltaAmount !== null ? Math.abs(drift.deltaAmount) : undefined,
      currency: item.currency,
      confidence: 'calculated_estimate',
      sourceAttribution: `${item.sourceKind.toUpperCase()} recalculation from user-entered actuals`,
      timestamp: nowIso,
      decisionRef: {
        kind: item.sourceKind,
        id: item.sourceId,
        title: item.title,
      },
      recommendedAction: drift.recommendedNextStep,
      materiality: drift.isMaterial ? 'material' : 'minor',
    });
  }

  return opportunities;
}
