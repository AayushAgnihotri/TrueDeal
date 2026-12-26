import { formatMoney } from '../format';
import { round2 } from '../validate';
import { OpportunityItem, WatchlistItem } from './types';
import { summarizeWatchlistItem } from './watchlist';

/**
 * Generates deterministic price opportunities from observed watchlist items.
 * Never invents live prices; uses only recorded observations.
 */
export function detectPriceOpportunities(
  items: WatchlistItem[],
  locale: string,
  nowIso: string,
): OpportunityItem[] {
  const opportunities: OpportunityItem[] = [];

  for (const item of items) {
    if (item.paused) continue;
    const summary = summarizeWatchlistItem(item);
    if (!summary.hasObservation || summary.latestPrice === null) continue;

    const latestObs = item.history[item.history.length - 1];
    const sourceAttribution = latestObs
      ? `${latestObs.sourceLabel} (${latestObs.observedAt.slice(0, 10)})`
      : `${item.merchant} (manual entry)`;
    const confidence = latestObs?.confidence ?? 'user_entered';

    if (summary.atOrBelowTarget) {
      const savingsVsMax =
        item.maxPrice !== undefined
          ? round2(Math.max(0, item.maxPrice - summary.latestPrice))
          : undefined;
      opportunities.push({
        id: `opp-target-${item.id}`,
        dedupeKey: `target:${item.id}:${summary.latestPrice}:${item.targetPrice}`,
        type: 'target_price_reached',
        status: 'new',
        title: `Target price reached for ${item.name}`,
        explanation: `Observed price ${formatMoney(summary.latestPrice, item.currency, locale)} is at or below your target of ${formatMoney(item.targetPrice, item.currency, locale)}.`,
        triggeringObservation: `Observed ${formatMoney(summary.latestPrice, item.currency, locale)} at ${item.merchant}`,
        previousValue: formatMoney(item.targetPrice, item.currency, locale),
        updatedValue: formatMoney(summary.latestPrice, item.currency, locale),
        estimatedImpact: savingsVsMax,
        currency: item.currency,
        confidence,
        sourceAttribution,
        timestamp: nowIso,
        decisionRef: { kind: 'watchlist', id: item.id, title: item.name },
        recommendedAction: 'Review product and decide whether to purchase.',
        materiality: 'material',
      });
    }

    if (summary.priceDelta !== null && summary.previousPrice !== null) {
      if (summary.priceDelta < -0.01) {
        const drop = round2(Math.abs(summary.priceDelta));
        opportunities.push({
          id: `opp-drop-${item.id}`,
          dedupeKey: `drop:${item.id}:${summary.previousPrice}:${summary.latestPrice}`,
          type: 'price_decreased',
          status: 'new',
          title: `Price dropped on ${item.name}`,
          explanation: `Price decreased by ${formatMoney(drop, item.currency, locale)} from ${formatMoney(summary.previousPrice, item.currency, locale)} to ${formatMoney(summary.latestPrice, item.currency, locale)}.`,
          triggeringObservation: `New observation ${formatMoney(summary.latestPrice, item.currency, locale)}`,
          previousValue: formatMoney(summary.previousPrice, item.currency, locale),
          updatedValue: formatMoney(summary.latestPrice, item.currency, locale),
          estimatedImpact: drop,
          currency: item.currency,
          confidence,
          sourceAttribution,
          timestamp: nowIso,
          decisionRef: { kind: 'watchlist', id: item.id, title: item.name },
          recommendedAction: 'Check if total ownership cost now beats alternatives.',
          materiality: drop >= summary.previousPrice * 0.05 ? 'material' : 'minor',
        });
      } else if (summary.priceDelta > 0.01) {
        const hike = round2(summary.priceDelta);
        opportunities.push({
          id: `opp-hike-${item.id}`,
          dedupeKey: `hike:${item.id}:${summary.previousPrice}:${summary.latestPrice}`,
          type: 'price_increased',
          status: 'action_required',
          title: `Price increased on ${item.name}`,
          explanation: `Price rose by ${formatMoney(hike, item.currency, locale)} to ${formatMoney(summary.latestPrice, item.currency, locale)}${summary.aboveMaxPrice ? ' (exceeds your max price)' : ''}.`,
          triggeringObservation: `New observation ${formatMoney(summary.latestPrice, item.currency, locale)}`,
          previousValue: formatMoney(summary.previousPrice, item.currency, locale),
          updatedValue: formatMoney(summary.latestPrice, item.currency, locale),
          estimatedImpact: hike,
          currency: item.currency,
          confidence,
          sourceAttribution,
          timestamp: nowIso,
          decisionRef: { kind: 'watchlist', id: item.id, title: item.name },
          recommendedAction: summary.aboveMaxPrice
            ? 'Consider pausing or switching to an alternative.'
            : 'Monitor for price pullback before buying.',
          materiality: summary.aboveMaxPrice ? 'material' : 'minor',
        });
      }
    }
  }

  return opportunities;
}
