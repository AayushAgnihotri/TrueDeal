import {
  detectDecisionDriftOpportunities,
  RadarDecisionSources,
} from './decisionDrift';
import { detectPriceOpportunities } from './priceAlerts';
import { detectRecurringOpportunities } from './recurringExpenses';
import { OpportunityItem, RadarStateSnapshot } from './types';

/**
 * Runs deterministic opportunity detection across watchlists, recurring expenses,
 * and monitored decisions while deduplicating unchanged observations and preserving
 * user-triaged statuses (`investigating`, `action_required`, `resolved`, `dismissed`).
 */
export function detectAllOpportunities(
  state: RadarStateSnapshot,
  sources: RadarDecisionSources,
  locale: string,
  nowIso = new Date().toISOString(),
): OpportunityItem[] {
  if (state.notificationPrefs.monitoringPaused) {
    return state.opportunities;
  }

  const generated: OpportunityItem[] = [];

  if (state.notificationPrefs.priceTargetAlerts) {
    generated.push(
      ...detectPriceOpportunities(state.watchlists, locale, nowIso),
    );
  }
  if (state.notificationPrefs.renewalReminders) {
    generated.push(
      ...detectRecurringOpportunities(state.recurringExpenses, locale, nowIso),
    );
  }
  if (state.notificationPrefs.driftAlerts) {
    generated.push(
      ...detectDecisionDriftOpportunities(
        state.monitoredDecisions,
        sources,
        nowIso,
      ),
    );
  }

  const existingByKey = new Map<string, OpportunityItem>();
  for (const existing of state.opportunities) {
    existingByKey.set(existing.dedupeKey, existing);
  }

  const merged: OpportunityItem[] = [];
  const seenKeys = new Set<string>();

  for (const fresh of generated) {
    seenKeys.add(fresh.dedupeKey);
    const prev = existingByKey.get(fresh.dedupeKey);
    if (prev) {
      // Prevent duplicate alert for same unchanged observation; preserve user's status
      merged.push({
        ...prev,
        title: fresh.title,
        explanation: fresh.explanation,
        estimatedImpact: fresh.estimatedImpact,
      });
    } else {
      merged.push(fresh);
    }
  }

  // Retain resolved/dismissed or manually triaged historical items
  for (const prev of state.opportunities) {
    if (!seenKeys.has(prev.dedupeKey)) {
      merged.push(prev);
    }
  }

  return merged;
}
