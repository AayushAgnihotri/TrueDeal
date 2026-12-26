import { evaluateEventsAtMonth } from '../decisionTwin/events';
import {
  LifeMapDecisionEntry,
  LifeMapSources,
} from './types';

export interface EntryMonthFlow {
  entryId: string;
  entryTitle: string;
  inflow: number;
  recurringOutflow: number;
  oneTimeOutflow: number;
  assetPurchaseOutflow: number;
  debtOutflow: number;
}

/**
 * Extracts a single decision entry's incremental cash-flow impact at portfolio month `m`.
 * Applies `conversionRateToPortfolio` when currencies differ and a rate is supplied.
 */
export function evaluateEntryAtMonth(
  entry: LifeMapDecisionEntry,
  portfolioCurrency: string,
  month: number,
  sources: LifeMapSources,
): { flow: EntryMonthFlow | null; currencyError?: string } {
  if (month < entry.startMonth) {
    return { flow: null };
  }

  let rate = 1;
  if (entry.currency !== portfolioCurrency) {
    if (!entry.conversionRateToPortfolio || entry.conversionRateToPortfolio <= 0) {
      return {
        flow: null,
        currencyError: `${entry.title} uses ${entry.currency}, which differs from portfolio currency ${portfolioCurrency} without a conversion rate.`,
      };
    }
    rate = entry.conversionRateToPortfolio;
  }

  const localMonth = month - entry.startMonth + 1;

  if (entry.sourceKind === 'studio') {
    const ws = sources.studios.find((s) => s.id === entry.sourceId);
    if (!ws || ws.alternatives.length === 0) return { flow: null };
    // Use chosen follow-up alternative if decided, otherwise first alternative
    const chosen =
      (ws.followUp?.chosenAlternativeId
        ? ws.alternatives.find((a) => a.id === ws.followUp?.chosenAlternativeId)
        : undefined) ?? ws.alternatives[0];

    const isAsset = ws.category === 'housing' || ws.category === 'vehicle';
    const initial = (chosen.initialCost ?? 0) * rate;
    const recurring = (chosen.recurringMonthlyCost ?? 0) * rate;
    const benefit = (chosen.expectedMonthlyBenefit ?? 0) * rate;

    return {
      flow: {
        entryId: entry.id,
        entryTitle: entry.title,
        inflow: benefit,
        recurringOutflow: recurring,
        oneTimeOutflow: localMonth === 1 && !isAsset ? initial : 0,
        assetPurchaseOutflow: localMonth === 1 && isAsset ? initial : 0,
        debtOutflow: 0,
      },
    };
  }

  if (entry.sourceKind === 'recurring') {
    const rec = sources.recurringExpenses?.find((r) => r.id === entry.sourceId);
    if (!rec || rec.paused) return { flow: null };
    const monthly =
      (rec.frequency === 'monthly' ? rec.amount : rec.amount / 12) * rate;
    return {
      flow: {
        entryId: entry.id,
        entryTitle: entry.title,
        inflow: 0,
        recurringOutflow: monthly,
        oneTimeOutflow: 0,
        assetPurchaseOutflow: 0,
        debtOutflow: 0,
      },
    };
  }

  // Twin simulation source
  const twin = sources.twins.find((t) => t.id === entry.sourceId);
  if (!twin) return { flow: null };
  const alt = twin.alternatives[0];
  const evImpact = evaluateEventsAtMonth(twin.events, localMonth);

  const altInitial = localMonth === 1 ? (alt?.initialCost ?? 0) : 0;
  const altRecurring = alt?.recurringMonthlyCost ?? 0;
  const altBenefit = alt?.expectedMonthlyBenefit ?? 0;

  let debtOutflow = 0;
  for (const ev of twin.events) {
    if (
      ev.type === 'loan_repayment' &&
      evImpact.activeEventIds.includes(ev.id)
    ) {
      debtOutflow += ev.amount;
    }
  }

  return {
    flow: {
      entryId: entry.id,
      entryTitle: entry.title,
      inflow: (altBenefit + evImpact.inflow + evImpact.oneTimeInflow) * rate,
      recurringOutflow: (altRecurring + evImpact.outflow) * rate,
      oneTimeOutflow:
        (evImpact.oneTimeOutflow + (!alt?.isAssetPurchase ? altInitial : 0)) *
        rate,
      assetPurchaseOutflow:
        (evImpact.assetPurchaseOutflow + (alt?.isAssetPurchase ? altInitial : 0)) *
        rate,
      debtOutflow: debtOutflow * rate,
    },
  };
}
