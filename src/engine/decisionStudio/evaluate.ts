import { round2 } from '../validate';
import {
  CategoryFieldConfig,
  CriterionBreakdown,
  DecisionCategory,
  DecisionWorkspace,
  EvaluatedAlternative,
  NormalizedCriterion,
  QualitativeLevel,
  ScenarioModifier,
  StudioAlternative,
  StudioCriterion,
} from './types';
import { normalizeWeights } from './weights';

export const CATEGORY_FIELD_CONFIG: Record<DecisionCategory, CategoryFieldConfig> = {
  career: {
    label: 'Career',
    showInitialCost: false,
    initialCostLabel: 'Relocation / transition cost',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly commute / work expenses',
    showExpectedBenefit: true,
    expectedBenefitLabel: 'Expected monthly take-home pay',
    showTimeHours: true,
    timeHoursLabel: 'Hours per week (work + commute)',
  },
  housing: {
    label: 'Housing',
    showInitialCost: true,
    initialCostLabel: 'Deposit / down payment & closing',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly rent / mortgage + upkeep',
    showExpectedBenefit: false,
    expectedBenefitLabel: 'Expected monthly equity / rental offset',
    showTimeHours: true,
    timeHoursLabel: 'Weekly commute hours',
  },
  vehicle: {
    label: 'Vehicle',
    showInitialCost: true,
    initialCostLabel: 'Purchase price / down payment',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly fuel, insurance & upkeep',
    showExpectedBenefit: false,
    expectedBenefitLabel: 'Monthly resale / allowance offset',
    showTimeHours: true,
    timeHoursLabel: 'Weekly travel / maintenance hours',
  },
  education: {
    label: 'Education',
    showInitialCost: true,
    initialCostLabel: 'Tuition, books & fees',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly study living costs',
    showExpectedBenefit: true,
    expectedBenefitLabel: 'Expected monthly salary boost after',
    showTimeHours: true,
    timeHoursLabel: 'Study hours per week',
  },
  technology: {
    label: 'Technology',
    showInitialCost: true,
    initialCostLabel: 'Purchase & setup price',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly subscriptions & upkeep',
    showExpectedBenefit: false,
    expectedBenefitLabel: 'Monthly productivity / resale gain',
    showTimeHours: true,
    timeHoursLabel: 'Weekly time saved / spent',
  },
  business: {
    label: 'Business',
    showInitialCost: true,
    initialCostLabel: 'Startup / capital outlay',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly operating expenses',
    showExpectedBenefit: true,
    expectedBenefitLabel: 'Expected monthly revenue / margin',
    showTimeHours: true,
    timeHoursLabel: 'Hours per week required',
  },
  lifestyle: {
    label: 'Lifestyle',
    showInitialCost: true,
    initialCostLabel: 'One-time setup / commitment cost',
    showRecurringCost: true,
    recurringCostLabel: 'Monthly recurring cost',
    showExpectedBenefit: false,
    expectedBenefitLabel: 'Monthly financial offset',
    showTimeHours: true,
    timeHoursLabel: 'Weekly time commitment (hrs)',
  },
  custom: {
    label: 'Custom',
    showInitialCost: true,
    initialCostLabel: 'Initial cost',
    showRecurringCost: true,
    recurringCostLabel: 'Recurring monthly cost',
    showExpectedBenefit: true,
    expectedBenefitLabel: 'Expected monthly financial benefit',
    showTimeHours: true,
    timeHoursLabel: 'Time commitment (hrs/week)',
  },
};

export const DEFAULT_STUDIO_CRITERIA: StudioCriterion[] = [
  { id: 'financial', label: 'Financial impact', weight: 30 },
  { id: 'time', label: 'Time impact', weight: 20 },
  { id: 'risk', label: 'Risk & downside', weight: 15 },
  { id: 'flexibility', label: 'Flexibility & reversibility', weight: 15 },
  { id: 'convenience', label: 'Convenience', weight: 10 },
  { id: 'longTermBenefit', label: 'Long-term benefit', weight: 10 },
];

function mapRiskToScore(risk?: QualitativeLevel): number | null {
  if (!risk) return null;
  if (risk === 'low') return 90;
  if (risk === 'medium') return 55;
  return 20;
}

function mapFlexibilityToScore(flex?: QualitativeLevel): number | null {
  if (!flex) return null;
  if (flex === 'high') return 90;
  if (flex === 'medium') return 55;
  return 20;
}

function mapScore10To100(score?: number): number | null {
  if (score === undefined || !Number.isFinite(score)) return null;
  return round2(Math.max(0, Math.min(100, score * 10)));
}

export interface FinancialEvaluation {
  financialKnown: boolean;
  totalCost: number | null;
  totalBenefit: number | null;
  netFinancialCost: number | null;
  monthlyNetCost: number | null;
  missingFields: string[];
}

export function evaluateAlternativeFinancials(
  alt: StudioAlternative,
  category: DecisionCategory,
  horizonMonths: number,
  modifier: ScenarioModifier = {
    costMultiplier: 1,
    benefitMultiplier: 1,
    timeMultiplier: 1,
  },
): FinancialEvaluation {
  const cfg = CATEGORY_FIELD_CONFIG[category];
  const missingFields: string[] = [];

  if (cfg.showInitialCost && alt.initialCost === undefined) {
    missingFields.push(cfg.initialCostLabel);
  }
  if (cfg.showRecurringCost && alt.recurringMonthlyCost === undefined) {
    missingFields.push(cfg.recurringCostLabel);
  }
  if (cfg.showExpectedBenefit && alt.expectedMonthlyBenefit === undefined) {
    missingFields.push(cfg.expectedBenefitLabel);
  }

  const hasAnyFinancial =
    alt.initialCost !== undefined ||
    alt.recurringMonthlyCost !== undefined ||
    alt.expectedMonthlyBenefit !== undefined;

  if (!hasAnyFinancial || missingFields.length > 0) {
    return {
      financialKnown: false,
      totalCost: null,
      totalBenefit: null,
      netFinancialCost: null,
      monthlyNetCost: null,
      missingFields,
    };
  }

  const months = Math.max(1, Math.round(horizonMonths));
  const init = (alt.initialCost ?? 0) * modifier.costMultiplier;
  const rec = (alt.recurringMonthlyCost ?? 0) * modifier.costMultiplier;
  const ben = (alt.expectedMonthlyBenefit ?? 0) * modifier.benefitMultiplier;

  const totalCost = round2(init + rec * months);
  const totalBenefit = round2(ben * months);
  const netFinancialCost = round2(totalCost - totalBenefit);
  const monthlyNetCost = round2(netFinancialCost / months);

  return {
    financialKnown: true,
    totalCost,
    totalBenefit,
    netFinancialCost,
    monthlyNetCost,
    missingFields: [],
  };
}

function normalizeRelativeLowerIsBetter(
  values: (number | null)[],
): (number | null)[] {
  const known = values.filter((v): v is number => v !== null);
  if (known.length === 0) return values.map(() => null);
  const minVal = Math.min(...known);
  const maxVal = Math.max(...known);
  const span = maxVal - minVal;

  return values.map((v) => {
    if (v === null) return null;
    if (span < 0.01) return 80; // all known alternatives tie on this dimension
    // Scale between 20 and 100 so worst isn't crushed to 0
    return round2(20 + ((maxVal - v) / span) * 80);
  });
}

export function evaluateStudioAlternatives(
  workspace: DecisionWorkspace,
  modifier: ScenarioModifier = {
    costMultiplier: 1,
    benefitMultiplier: 1,
    timeMultiplier: 1,
  },
): {
  normalizedCriteria: NormalizedCriterion[];
  weightWarnings: string[];
  alternatives: EvaluatedAlternative[];
  financialLeaderId: string | null;
  preferenceLeaderId: string | null;
} {
  const { normalized, warnings: weightWarnings } = normalizeWeights(
    workspace.criteria,
  );

  const financials = workspace.alternatives.map((alt) =>
    evaluateAlternativeFinancials(
      alt,
      workspace.category,
      workspace.horizonMonths,
      modifier,
    ),
  );

  const financialScores = normalizeRelativeLowerIsBetter(
    financials.map((f) => f.netFinancialCost),
  );
  const timeScores = normalizeRelativeLowerIsBetter(
    workspace.alternatives.map((a) =>
      a.timeHoursPerWeek !== undefined
        ? round2(a.timeHoursPerWeek * modifier.timeMultiplier)
        : null,
    ),
  );

  const evaluated: EvaluatedAlternative[] = workspace.alternatives.map(
    (alt, idx) => {
      const fin = financials[idx];
      const missingCriteria: string[] = [];
      let knownWeightSum = 0;
      let weightedScoreSum = 0;

      const criterionBreakdown: CriterionBreakdown[] = normalized.map((crit) => {
        let rawScore: number | null = null;
        if (crit.id === 'financial') {
          rawScore = financialScores[idx];
        } else if (crit.id === 'time') {
          rawScore = timeScores[idx];
        } else if (crit.id === 'risk') {
          rawScore = mapRiskToScore(alt.riskLevel);
        } else if (crit.id === 'flexibility') {
          rawScore = mapFlexibilityToScore(alt.flexibility);
        } else if (crit.id === 'convenience') {
          rawScore = mapScore10To100(alt.convenienceScore);
        } else if (crit.id === 'longTermBenefit') {
          rawScore = mapScore10To100(alt.longTermBenefitScore);
        } else {
          rawScore = mapScore10To100(alt.customScores?.[crit.id]);
        }

        if (rawScore === null) {
          missingCriteria.push(crit.label);
        } else {
          knownWeightSum += crit.normalizedWeight;
          weightedScoreSum += rawScore * crit.normalizedWeight;
        }

        return {
          criterionId: crit.id,
          label: crit.label,
          normalizedWeight: crit.normalizedWeight,
          rawScore,
          weightedContribution:
            rawScore === null
              ? 0
              : round2(rawScore * crit.normalizedWeight),
          isMissing: rawScore === null,
        };
      });

      const knownCriteriaCoveragePct = round2(knownWeightSum * 100);
      const preferenceScore =
        knownWeightSum > 0.001
          ? round2(weightedScoreSum / knownWeightSum)
          : null;

      const topDrivers = [...criterionBreakdown]
        .filter((b) => !b.isMissing && b.rawScore !== null && b.rawScore >= 65)
        .sort((x, y) => y.weightedContribution - x.weightedContribution)
        .slice(0, 2)
        .map(
          (b) =>
            `${b.label} (${b.rawScore}/100 at ${round2(b.normalizedWeight * 100)}% weight)`,
        );

      return {
        id: alt.id,
        name: alt.name,
        financialKnown: fin.financialKnown,
        totalCost: fin.totalCost,
        totalBenefit: fin.totalBenefit,
        netFinancialCost: fin.netFinancialCost,
        monthlyNetCost: fin.monthlyNetCost,
        missingFinancialFields: fin.missingFields,
        preferenceScore,
        knownCriteriaCoveragePct,
        missingCriteria,
        criterionBreakdown,
        riskIndicator: alt.riskLevel ?? 'unknown',
        topDrivers,
        pros: alt.pros,
        cons: alt.cons,
        notes: alt.notes,
      };
    },
  );

  // Financial leader: lowest net financial cost among known alternatives
  const knownFinancialAlts = evaluated.filter(
    (a) => a.financialKnown && a.netFinancialCost !== null,
  );
  let financialLeaderId: string | null = null;
  if (knownFinancialAlts.length > 0) {
    const sortedFin = [...knownFinancialAlts].sort(
      (x, y) => (x.netFinancialCost ?? 0) - (y.netFinancialCost ?? 0),
    );
    financialLeaderId = sortedFin[0].id;
  }

  // Preference leader: highest weighted preference score among alternatives with known criteria
  const knownPrefAlts = evaluated.filter((a) => a.preferenceScore !== null);
  let preferenceLeaderId: string | null = null;
  if (knownPrefAlts.length > 0) {
    const sortedPref = [...knownPrefAlts].sort(
      (x, y) => (y.preferenceScore ?? 0) - (x.preferenceScore ?? 0),
    );
    preferenceLeaderId = sortedPref[0].id;
  }

  return {
    normalizedCriteria: normalized,
    weightWarnings,
    alternatives: evaluated,
    financialLeaderId,
    preferenceLeaderId,
  };
}
