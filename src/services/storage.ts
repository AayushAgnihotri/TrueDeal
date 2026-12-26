import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { NumericMap, TemplateId } from '@/src/store/inputsStore';
import { ThemeMode } from '@/src/theme/tokens';

export const ENGINE_VERSION = '1.1.0';
export const CURRENT_SCHEMA_VERSION = 2;
export const SETTINGS_STORAGE_KEY = 'truedeal.settings.v1';
export const HISTORY_STORAGE_KEY = 'truedeal.history.v1';

export interface PersistedSettings {
  currency: string;
  locale: string;
  theme: ThemeMode;
  defaultYears: number;
  defaultTimeValue: number;
  onboardingDone: boolean;
  plan?: 'free' | 'plus';
}

export type FollowUpStatus = 'pending' | 'chose_a' | 'chose_b' | 'skipped';

export interface DecisionFollowUp {
  status: FollowUpStatus;
  actualCost?: number;
  actualSavings?: number;
  journalNote?: string;
  updatedAt?: string;
}

export interface HistoryItem {
  id: string;
  schemaVersion?: number;
  templateId: TemplateId;
  title: string;
  createdAt: string;
  updatedAt: string;
  pinned?: boolean;
  note?: string;
  followUp?: DecisionFollowUp;
  optionAName: string;
  optionBName: string;
  inputs: {
    a: NumericMap;
    b?: NumericMap;
    valueOfTimePerHour?: number;
  };
  resultSnapshot: {
    headlineLabel: string;
    headlineValue: string;
    winner?: 'a' | 'b' | 'tie';
  };
  engineVersion: string;
}

export async function loadSettings(): Promise<Partial<PersistedSettings> | null> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedSettings>;
  } catch {
    return null;
  }
}

export async function saveSettings(settings: PersistedSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors silently in v1
  }
}

export function computeMoneySavedSummary(items: HistoryItem[]): {
  totalSaved: number;
  followedUpCount: number;
} {
  let totalSaved = 0;
  let followedUpCount = 0;
  for (const item of items) {
    if (item.followUp && item.followUp.status !== 'pending') {
      followedUpCount += 1;
    }
    if (item.followUp?.actualSavings && item.followUp.actualSavings > 0) {
      totalSaved += item.followUp.actualSavings;
    }
  }
  return {
    totalSaved: Math.round(totalSaved * 100) / 100,
    followedUpCount,
  };
}

export function migrateHistoryItem(item: HistoryItem): HistoryItem {
  const version = item.schemaVersion ?? 1;
  if (version >= CURRENT_SCHEMA_VERSION) {
    return item;
  }
  return {
    ...item,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    pinned: item.pinned ?? false,
  };
}

export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as HistoryItem[]).map(migrateHistoryItem);
  } catch {
    return [];
  }
}

export async function saveHistory(items: HistoryItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors silently in v1
  }
}

export function exportHistoryJson(items: HistoryItem[]): string {
  return JSON.stringify(
    {
      app: 'TrueDeal',
      engineVersion: ENGINE_VERSION,
      exportedAt: new Date().toISOString(),
      items,
    },
    null,
    2,
  );
}

function escapeCsvCell(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportHistoryCsv(items: HistoryItem[]): string {
  const header = [
    'ID',
    'Title',
    'Template',
    'Headline',
    'Value',
    'Winner',
    'Pinned',
    'UpdatedAt',
  ].join(',');

  const rows = items.map((item) =>
    [
      escapeCsvCell(item.id),
      escapeCsvCell(item.title),
      escapeCsvCell(item.templateId),
      escapeCsvCell(item.resultSnapshot.headlineLabel),
      escapeCsvCell(item.resultSnapshot.headlineValue),
      escapeCsvCell(item.resultSnapshot.winner ?? ''),
      item.pinned ? 'true' : 'false',
      escapeCsvCell(item.updatedAt),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

const templateIdSchema = z.enum([
  'device',
  'appliance',
  'subscription',
  'car',
  'bill-optimizer',
  'education-roi',
  'compare-product',
  'compare-subscription',
  'job',
  'rent-vs-buy',
  'repair-vs-replace',
  'buy-rent-lease',
]);

const numericMapSchema = z.record(z.string(), z.number().finite());

const followUpSchema = z.object({
  status: z.enum(['pending', 'chose_a', 'chose_b', 'skipped']),
  actualCost: z.number().finite().min(0).optional(),
  actualSavings: z.number().finite().min(0).optional(),
  journalNote: z.string().optional(),
  updatedAt: z.string().optional(),
});

const historyItemSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.number().int().min(1).optional(),
  templateId: templateIdSchema,
  title: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  pinned: z.boolean().optional(),
  note: z.string().optional(),
  followUp: followUpSchema.optional(),
  optionAName: z.string(),
  optionBName: z.string(),
  inputs: z.object({
    a: numericMapSchema,
    b: numericMapSchema.optional(),
    valueOfTimePerHour: z.number().finite().optional(),
  }),
  resultSnapshot: z.object({
    headlineLabel: z.string(),
    headlineValue: z.string(),
    winner: z.enum(['a', 'b', 'tie']).optional(),
  }),
  engineVersion: z.string().min(1),
});

export function parseImportedHistoryJson(raw: string): HistoryItem[] {
  const parsed = JSON.parse(raw) as { items?: unknown } | unknown[];
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray(parsed.items)
      ? parsed.items
      : null;

  if (!list) {
    throw new Error('Invalid TrueDeal backup format.');
  }

  const validItems: HistoryItem[] = [];
  for (const entry of list) {
    const result = historyItemSchema.safeParse(entry);
    if (result.success) {
      validItems.push(migrateHistoryItem(result.data));
    }
  }
  return validItems;
}
