import { round2 } from '../validate';
import { LifeEvent } from './types';

export interface MonthlyEventImpact {
  inflow: number;
  outflow: number;
  oneTimeInflow: number;
  oneTimeOutflow: number;
  assetPurchaseOutflow: number;
  activeEventIds: string[];
}

/**
 * Evaluates all overlapping life events active in simulation month `month` (1-indexed).
 * Separates recurring inflows/outflows, one-time shocks, and asset purchases.
 */
export function evaluateEventsAtMonth(
  events: LifeEvent[],
  month: number,
): MonthlyEventImpact {
  let inflow = 0;
  let outflow = 0;
  let oneTimeInflow = 0;
  let oneTimeOutflow = 0;
  let assetPurchaseOutflow = 0;
  const activeEventIds: string[] = [];

  for (const ev of events) {
    if (month < ev.startMonth) continue;
    const elapsed = month - ev.startMonth;
    if (ev.durationMonths !== undefined && elapsed >= ev.durationMonths) {
      continue;
    }

    const growthFactor =
      ev.annualGrowthPct !== undefined && ev.annualGrowthPct !== 0
        ? Math.pow(1 + ev.annualGrowthPct / 100, Math.floor(elapsed / 12))
        : 1;
    const amt = round2(Math.max(0, ev.amount) * growthFactor);

    let appliesThisMonth = false;
    if (ev.frequency === 'once') {
      appliesThisMonth = month === ev.startMonth;
    } else if (ev.frequency === 'monthly') {
      appliesThisMonth = true;
    } else if (ev.frequency === 'annual') {
      appliesThisMonth = elapsed % 12 === 0;
    }

    if (!appliesThisMonth) continue;
    activeEventIds.push(ev.id);

    if (ev.frequency === 'once') {
      if (ev.direction === 'inflow') {
        oneTimeInflow += amt;
      } else if (ev.direction === 'asset_purchase') {
        assetPurchaseOutflow += amt;
      } else {
        oneTimeOutflow += amt;
      }
    } else {
      if (ev.direction === 'inflow') {
        inflow += amt;
      } else if (ev.direction === 'asset_purchase') {
        assetPurchaseOutflow += amt;
      } else {
        outflow += amt;
      }
    }
  }

  return {
    inflow: round2(inflow),
    outflow: round2(outflow),
    oneTimeInflow: round2(oneTimeInflow),
    oneTimeOutflow: round2(oneTimeOutflow),
    assetPurchaseOutflow: round2(assetPurchaseOutflow),
    activeEventIds,
  };
}
