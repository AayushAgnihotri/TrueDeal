import { formatMoney } from '../format';
import { round2 } from '../validate';
import { OpportunityItem, RecurringExpenseItem } from './types';

export function computeAnnualizedCost(item: RecurringExpenseItem): number {
  return round2(item.frequency === 'monthly' ? item.amount * 12 : item.amount);
}

export function daysUntilDate(dateStr: string, nowIso: string): number | null {
  const target = Date.parse(dateStr);
  const now = Date.parse(nowIso.slice(0, 10));
  if (!Number.isFinite(target) || !Number.isFinite(now)) return null;
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
}

export function detectRecurringOpportunities(
  items: RecurringExpenseItem[],
  locale: string,
  nowIso: string,
): OpportunityItem[] {
  const opportunities: OpportunityItem[] = [];

  for (const item of items) {
    if (item.paused) continue;
    const annual = computeAnnualizedCost(item);
    const daysLeft = daysUntilDate(item.nextRenewalDate, nowIso);

    if (daysLeft !== null && daysLeft >= 0 && daysLeft <= item.reminderDaysBefore) {
      opportunities.push({
        id: `opp-ren-${item.id}`,
        dedupeKey: `renewal:${item.id}:${item.nextRenewalDate}`,
        type: 'renewal_approaching',
        status: 'action_required',
        title: `Upcoming renewal: ${item.serviceName}`,
        explanation: `${item.serviceName} renews in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (${item.nextRenewalDate}) for ${formatMoney(item.amount, item.currency, locale)} (${formatMoney(annual, item.currency, locale)}/yr).`,
        triggeringObservation: `Renewal date ${item.nextRenewalDate}`,
        updatedValue: formatMoney(annual, item.currency, locale),
        estimatedImpact: annual,
        currency: item.currency,
        confidence: 'user_entered',
        sourceAttribution: 'Recurring expense tracker (user-entered)',
        timestamp: nowIso,
        decisionRef: { kind: 'recurring', id: item.id, title: item.serviceName },
        recommendedAction: 'Confirm you still actively use this service or cancel before renewal.',
        materiality: 'material',
      });
    }

    if (
      item.previousAmount !== undefined &&
      item.amount > item.previousAmount + 0.01
    ) {
      const prevAnnual = round2(
        item.frequency === 'monthly'
          ? item.previousAmount * 12
          : item.previousAmount,
      );
      const extraAnnual = round2(annual - prevAnnual);
      opportunities.push({
        id: `opp-rec-hike-${item.id}`,
        dedupeKey: `rec_hike:${item.id}:${item.previousAmount}:${item.amount}`,
        type: 'price_increased',
        status: 'new',
        title: `${item.serviceName} rate increased`,
        explanation: `Updated rate adds ${formatMoney(extraAnnual, item.currency, locale)}/yr compared to your previous ${formatMoney(item.previousAmount, item.currency, locale)}/${item.frequency === 'monthly' ? 'mo' : 'yr'}.`,
        triggeringObservation: `User updated recurring amount to ${formatMoney(item.amount, item.currency, locale)}`,
        previousValue: formatMoney(item.previousAmount, item.currency, locale),
        updatedValue: formatMoney(item.amount, item.currency, locale),
        estimatedImpact: extraAnnual,
        currency: item.currency,
        confidence: 'user_entered',
        sourceAttribution: 'Recurring expense tracker (user-entered)',
        timestamp: nowIso,
        decisionRef: { kind: 'recurring', id: item.id, title: item.serviceName },
        recommendedAction: 'Evaluate alternatives in Bill Optimizer or cancel before next billing.',
        materiality: 'material',
      });
    }
  }

  return opportunities;
}
