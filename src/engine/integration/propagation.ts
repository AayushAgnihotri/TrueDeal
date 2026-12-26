import { evaluateDecisionWorkspace } from '../decisionStudio/comparison';
import { DecisionWorkspace } from '../decisionStudio/types';
import { compareTwinSimulation } from '../decisionTwin/comparison';
import { TwinSimulation } from '../decisionTwin/types';
import { evaluateLifeMapPortfolio } from '../lifeMap/portfolio';
import {
  LifeMapDecisionEntry,
  LifeMapSources,
  LifeMapWorkspace,
} from '../lifeMap/types';
import {
  DriftReconsiderationResult,
  MonitoredDecisionItem,
} from '../opportunityRadar/types';
import { round2 } from '../validate';
import {
  AssumptionImpactPreview,
  DecisionLifecycleStage,
  DecisionSnapshotRevision,
} from './types';

export type StudioAssumptionKey =
  | 'initialCost'
  | 'recurringMonthlyCost'
  | 'expectedMonthlyBenefit';

/**
 * Non-mutating recalculation preview when an assumption changes for a Decision Studio workspace.
 */
export function previewStudioAssumptionUpdate(
  studio: DecisionWorkspace,
  key: StudioAssumptionKey,
  newValue: number,
  targetAltId?: string,
): AssumptionImpactPreview {
  const origEval = evaluateDecisionWorkspace(studio);
  const altId =
    targetAltId ??
    studio.followUp?.chosenAlternativeId ??
    origEval.preferenceLeaderId ??
    studio.alternatives[0]?.id;

  const origAlt = studio.alternatives.find((a) => a.id === altId);
  const origEvalAlt = origEval.alternatives.find((a) => a.id === altId);
  const previousValue = origAlt?.[key] ?? null;

  const updatedStudio: DecisionWorkspace = {
    ...studio,
    alternatives: studio.alternatives.map((a) =>
      a.id === altId ? { ...a, [key]: newValue } : a,
    ),
  };
  const newEval = evaluateDecisionWorkspace(updatedStudio);
  const newEvalAlt = newEval.alternatives.find((a) => a.id === altId);

  const oldMetric = origEvalAlt?.netFinancialCost ?? null;
  const newMetric = newEvalAlt?.netFinancialCost ?? null;
  const delta =
    oldMetric !== null && newMetric !== null
      ? round2(newMetric - oldMetric)
      : null;
  const preferenceChanged =
    origEval.preferenceLeaderId !== null &&
    newEval.preferenceLeaderId !== null &&
    origEval.preferenceLeaderId !== newEval.preferenceLeaderId;

  return {
    targetKind: 'studio',
    targetId: studio.id,
    targetTitle: studio.title,
    affectedAssumptionKey: key,
    previousValue,
    newValue,
    oldSummaryMetric: oldMetric,
    newSummaryMetric: newMetric,
    delta,
    preferenceChanged,
    isStale: previousValue !== newValue,
    explanation: preferenceChanged
      ? `Changing ${key} from ${previousValue ?? 'unset'} to ${newValue} flips the preferred option in ${studio.title}.`
      : delta !== null
        ? `Changing ${key} to ${newValue} shifts net financial cost by ${delta >= 0 ? '+' : ''}${delta.toFixed(0)}.`
        : `Updated ${key} to ${newValue}.`,
  };
}

/**
 * Applies an approved assumption update to a Studio workspace while preserving revision history.
 */
export function applyApprovedStudioUpdate(
  studio: DecisionWorkspace,
  key: StudioAssumptionKey,
  newValue: number,
  reason: string,
  targetAltId?: string,
  nowIso = new Date().toISOString(),
): DecisionWorkspace & { revisions?: DecisionSnapshotRevision[] } {
  const preview = previewStudioAssumptionUpdate(
    studio,
    key,
    newValue,
    targetAltId,
  );
  const altId =
    targetAltId ??
    studio.followUp?.chosenAlternativeId ??
    studio.alternatives[0]?.id;

  const existingRevisions =
    (studio as DecisionWorkspace & { revisions?: DecisionSnapshotRevision[] })
      .revisions ?? [];

  const nextRevision: DecisionSnapshotRevision = {
    revision: existingRevisions.length + 1,
    savedAt: nowIso,
    reason,
    previousMetric: preview.oldSummaryMetric,
    newMetric: preview.newSummaryMetric,
  };

  return {
    ...studio,
    alternatives: studio.alternatives.map((a) =>
      a.id === altId ? { ...a, [key]: newValue } : a,
    ),
    updatedAt: nowIso,
    revisions: [...existingRevisions, nextRevision],
  };
}

/**
 * Non-mutating recalculation preview for a Decision Twin simulation.
 */
export function previewTwinAssumptionUpdate(
  twin: TwinSimulation,
  key: 'monthlyIncome' | 'monthlyFixedExpenses' | 'recurringMonthlyCost',
  newValue: number,
): AssumptionImpactPreview {
  const origRes = compareTwinSimulation(twin);
  const oldMetric =
    origRes.baselineProjections[0]?.endingCumulativeCashFlow ?? null;
  const previousValue =
    key === 'recurringMonthlyCost'
      ? (twin.alternatives[0]?.recurringMonthlyCost ?? null)
      : (twin.baseline[key] ?? null);

  const updatedTwin: TwinSimulation =
    key === 'recurringMonthlyCost'
      ? {
          ...twin,
          alternatives: twin.alternatives.map((a, idx) =>
            idx === 0 ? { ...a, recurringMonthlyCost: newValue } : a,
          ),
        }
      : {
          ...twin,
          baseline: {
            ...twin.baseline,
            [key]: newValue,
          },
        };

  const newRes = compareTwinSimulation(updatedTwin);
  const newMetric =
    newRes.baselineProjections[0]?.endingCumulativeCashFlow ?? null;
  const delta =
    oldMetric !== null && newMetric !== null
      ? round2(newMetric - oldMetric)
      : null;

  return {
    targetKind: 'twin',
    targetId: twin.id,
    targetTitle: twin.title,
    affectedAssumptionKey: key,
    previousValue,
    newValue,
    oldSummaryMetric: oldMetric,
    newSummaryMetric: newMetric,
    delta,
    preferenceChanged:
      origRes.baselineWinnerId !== null &&
      newRes.baselineWinnerId !== null &&
      origRes.baselineWinnerId !== newRes.baselineWinnerId,
    isStale: previousValue !== newValue,
    explanation:
      delta !== null
        ? `Updating ${key} shifts Twin ending cash flow by ${delta >= 0 ? '+' : ''}${delta.toFixed(0)}.`
        : `Updated ${key} to ${newValue} on ${twin.title}.`,
  };
}

/**
 * Non-mutating recalculation preview for a LifeMap portfolio baseline change.
 */
export function previewLifeMapAssumptionUpdate(
  lifeMap: LifeMapWorkspace,
  sources: LifeMapSources,
  key: 'monthlyIncome' | 'monthlyFixedExpenses' | 'currentSavings',
  newValue: number,
): AssumptionImpactPreview {
  const origRes = evaluateLifeMapPortfolio(lifeMap, sources);
  const oldMetric = origRes.runway.minimumSavingsBalance;
  const previousValue = lifeMap.baseline[key] ?? null;

  const updatedLm: LifeMapWorkspace = {
    ...lifeMap,
    baseline: {
      ...lifeMap.baseline,
      [key]: newValue,
    },
  };
  const newRes = evaluateLifeMapPortfolio(updatedLm, sources);
  const newMetric = newRes.runway.minimumSavingsBalance;
  const delta =
    oldMetric !== null && newMetric !== null
      ? round2(newMetric - oldMetric)
      : null;

  return {
    targetKind: 'lifemap',
    targetId: lifeMap.id,
    targetTitle: lifeMap.title,
    affectedAssumptionKey: key,
    previousValue,
    newValue,
    oldSummaryMetric: oldMetric,
    newSummaryMetric: newMetric,
    delta,
    preferenceChanged: false,
    isStale: previousValue !== newValue,
    explanation:
      delta !== null
        ? `Updating ${key} shifts LifeMap minimum savings by ${delta >= 0 ? '+' : ''}${delta.toFixed(0)}.`
        : `Updated ${key} to ${newValue} on ${lifeMap.title}.`,
  };
}

/**
 * Derives a unified DecisionLifecycleStage across Studio -> Twin -> LifeMap -> Radar.
 */
export function computeDecisionLifecycleStage(params: {
  studio: DecisionWorkspace;
  hasLinkedTwin: boolean;
  lifeMapEntries: LifeMapDecisionEntry[];
  monitored?: MonitoredDecisionItem;
  drift?: DriftReconsiderationResult;
}): DecisionLifecycleStage {
  const { studio, hasLinkedTwin, lifeMapEntries, monitored, drift } = params;

  if (studio.followUp?.status === 'decided' && studio.followUp.actualCost !== undefined) {
    return 'completed';
  }
  if (drift?.isMaterial || drift?.preferenceChanged) {
    return 'reassessment';
  }
  if (monitored && !monitored.paused) {
    return 'monitoring';
  }
  if (lifeMapEntries.some((e) => e.status === 'active')) {
    return 'active';
  }
  if (lifeMapEntries.some((e) => e.status === 'planned' || e.status === 'delayed')) {
    return 'planned';
  }
  if (hasLinkedTwin) {
    return 'simulated';
  }
  return 'considering';
}
