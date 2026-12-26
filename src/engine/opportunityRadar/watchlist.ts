import { parseProductUrl } from '../discovery';
import { round2 } from '../validate';
import { DataConfidence, PriceObservation, WatchlistItem } from './types';

export function extractWatchlistHintsFromUrl(rawUrl: string) {
  return parseProductUrl(rawUrl);
}

export function appendPriceObservation(
  item: WatchlistItem,
  price: number,
  sourceLabel: string,
  confidence: DataConfidence,
  observedAt = new Date().toISOString(),
): WatchlistItem {
  const obs: PriceObservation = {
    id: `obs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    price: round2(Math.max(0, price)),
    observedAt,
    sourceLabel,
    confidence,
  };
  return {
    ...item,
    currentPrice: obs.price,
    history: [...item.history, obs],
    updatedAt: observedAt,
  };
}

export interface WatchlistSummary {
  hasObservation: boolean;
  latestPrice: number | null;
  previousPrice: number | null;
  lowestObserved: number | null;
  highestObserved: number | null;
  priceDelta: number | null;
  atOrBelowTarget: boolean;
  aboveMaxPrice: boolean;
}

export function summarizeWatchlistItem(item: WatchlistItem): WatchlistSummary {
  if (item.history.length === 0 && item.currentPrice === undefined) {
    return {
      hasObservation: false,
      latestPrice: null,
      previousPrice: null,
      lowestObserved: null,
      highestObserved: null,
      priceDelta: null,
      atOrBelowTarget: false,
      aboveMaxPrice: false,
    };
  }

  const prices =
    item.history.length > 0
      ? item.history.map((h) => h.price)
      : [item.currentPrice ?? 0];
  const latestPrice = prices[prices.length - 1];
  const previousPrice = prices.length >= 2 ? prices[prices.length - 2] : null;
  const priceDelta =
    previousPrice !== null ? round2(latestPrice - previousPrice) : null;

  return {
    hasObservation: true,
    latestPrice,
    previousPrice,
    lowestObserved: Math.min(...prices),
    highestObserved: Math.max(...prices),
    priceDelta,
    atOrBelowTarget: latestPrice <= item.targetPrice,
    aboveMaxPrice:
      item.maxPrice !== undefined ? latestPrice > item.maxPrice : false,
  };
}
