import AsyncStorage from '@react-native-async-storage/async-storage';
import { NumericMap, TemplateId } from '@/src/store/inputsStore';
import { ThemeMode } from '@/src/theme/tokens';

export const ENGINE_VERSION = '1.0.0';
export const SETTINGS_STORAGE_KEY = 'truedeal.settings.v1';
export const HISTORY_STORAGE_KEY = 'truedeal.history.v1';

export interface PersistedSettings {
  currency: string;
  locale: string;
  theme: ThemeMode;
  defaultYears: number;
  onboardingDone: boolean;
}

export interface HistoryItem {
  id: string;
  templateId: TemplateId;
  title: string;
  createdAt: string;
  updatedAt: string;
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

export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryItem[]) : [];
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

  return list.filter(
    (item): item is HistoryItem =>
      Boolean(
        item &&
          typeof item === 'object' &&
          'id' in item &&
          'templateId' in item &&
          'inputs' in item,
      ),
  );
}
