import { round2 } from '../validate';
import { OpportunityItem, RecurringExpenseItem } from './types';
import { computeAnnualizedCost } from './recurringExpenses';

export interface RadarImpactSummary {
  activeOpportunitiesCount: number;
  actionRequiredCount: number;
  totalPotentialSavings: number;
  totalAnnualizedRecurring: number;
}

export function summarizeRadarImpact(
  opportunities: OpportunityItem[],
  recurring: RecurringExpenseItem[],
): RadarImpactSummary {
  const active = opportunities.filter(
    (o) => o.status !== 'dismissed' && o.status !== 'resolved',
  );
  const actionRequiredCount = active.filter(
    (o) => o.status === 'action_required',
  ).length;

  let totalPotentialSavings = 0;
  for (const opp of active) {
    if (
      (opp.type === 'target_price_reached' ||
        opp.type === 'price_decreased' ||
        opp.type === 'annual_savings_identified' ||
        opp.type === 'renewal_approaching') &&
      opp.estimatedImpact !== undefined &&
      opp.estimatedImpact > 0
    ) {
      totalPotentialSavings += opp.estimatedImpact;
    }
  }

  const totalAnnualizedRecurring = recurring
    .filter((r) => !r.paused)
    .reduce((sum, r) => sum + computeAnnualizedCost(r), 0);

  return {
    activeOpportunitiesCount: active.length,
    actionRequiredCount,
    totalPotentialSavings: round2(totalPotentialSavings),
    totalAnnualizedRecurring: round2(totalAnnualizedRecurring),
  };
}
