export type OpportunityStatus =
  | 'new'
  | 'investigating'
  | 'action_required'
  | 'resolved'
  | 'dismissed';

export type OpportunityType =
  | 'target_price_reached'
  | 'price_increased'
  | 'price_decreased'
  | 'assumptions_changed'
  | 'actual_exceeds_estimate'
  | 'renewal_approaching'
  | 'annual_savings_identified'
  | 'trajectory_changed'
  | 'preference_changed';

export type DataConfidence =
  | 'verified_observation'
  | 'user_entered'
  | 'calculated_estimate';

export interface PriceObservation {
  id: string;
  price: number;
  observedAt: string;
  sourceLabel: string;
  confidence: DataConfidence;
}

export interface WatchlistItem {
  id: string;
  name: string;
  url?: string;
  merchant: string;
  currency: string;
  currentPrice?: number;
  targetPrice: number;
  maxPrice?: number;
  paused: boolean;
  history: PriceObservation[];
  createdAt: string;
  updatedAt: string;
}

export interface RecurringExpenseItem {
  id: string;
  serviceName: string;
  amount: number;
  previousAmount?: number;
  currency: string;
  frequency: 'monthly' | 'annual';
  nextRenewalDate: string; // YYYY-MM-DD
  reminderDaysBefore: number;
  cancellationDeadline?: string;
  paused: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecisionActuals {
  initialCost?: number;
  recurringMonthlyCost?: number;
  expectedMonthlyBenefit?: number;
  observedAt?: string;
  notes?: string;
}

export interface MonitoredDecisionItem {
  id: string;
  sourceKind: 'studio' | 'twin' | 'lifemap';
  sourceId: string;
  title: string;
  currency: string;
  paused: boolean;
  originalSnapshot: {
    initialCost?: number;
    recurringMonthlyCost?: number;
    expectedMonthlyBenefit?: number;
    preferredId?: string;
    preferredName?: string;
  };
  actuals: DecisionActuals;
  lastCheckedAt: string;
}

export interface OpportunityRef {
  kind: 'studio' | 'twin' | 'lifemap' | 'watchlist' | 'recurring';
  id: string;
  title: string;
}

export interface OpportunityItem {
  id: string;
  dedupeKey: string;
  type: OpportunityType;
  status: OpportunityStatus;
  title: string;
  explanation: string;
  triggeringObservation: string;
  previousValue?: string;
  updatedValue?: string;
  estimatedImpact?: number;
  currency: string;
  confidence: DataConfidence;
  sourceAttribution: string;
  timestamp: string;
  decisionRef?: OpportunityRef;
  recommendedAction: string;
  materiality?: 'material' | 'minor';
}

export interface RadarNotificationPrefs {
  inAppAlerts: boolean;
  renewalReminders: boolean;
  priceTargetAlerts: boolean;
  driftAlerts: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  monitoringPaused: boolean;
}

export interface RadarStateSnapshot {
  schemaVersion: number;
  watchlists: WatchlistItem[];
  recurringExpenses: RecurringExpenseItem[];
  monitoredDecisions: MonitoredDecisionItem[];
  opportunities: OpportunityItem[];
  notificationPrefs: RadarNotificationPrefs;
}

export interface DriftReconsiderationResult {
  monitoredId: string;
  title: string;
  hasActuals: boolean;
  originalPreferredName?: string;
  recalculatedPreferredName?: string;
  preferenceChanged: boolean;
  causingAssumption: string;
  originalMetricValue: number | null;
  updatedMetricValue: number | null;
  deltaAmount: number | null;
  isMaterial: boolean;
  explanation: string;
  recommendedNextStep: string;
}
