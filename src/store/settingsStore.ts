import { create } from 'zustand';
import {
  loadSettings,
  PersistedSettings,
  saveSettings,
} from '@/src/services/storage';
import { ThemeMode } from '@/src/theme/tokens';

export interface SettingsState extends PersistedSettings {
  plan: 'free' | 'plus';
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setCurrency: (currency: string) => void;
  setLocale: (locale: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setDefaultYears: (years: number) => void;
  setDefaultTimeValue: (rate: number) => void;
  setOnboardingDone: (done: boolean) => void;
  setPlan: (plan: 'free' | 'plus') => void;
}

function detectDeviceLocale(): string {
  try {
    const resolved = Intl.NumberFormat().resolvedOptions().locale;
    return resolved || 'en-US';
  } catch {
    return 'en-US';
  }
}

function detectDefaultCurrency(locale: string): string {
  const upper = locale.toUpperCase();
  if (upper.includes('-IN') || upper.endsWith('_IN')) return 'INR';
  if (upper.includes('-GB') || upper.endsWith('_GB')) return 'GBP';
  if (upper.includes('-SA') || upper.endsWith('_SA')) return 'SAR';
  if (upper.includes('-AE') || upper.endsWith('_AE')) return 'AED';
  if (upper.includes('-JP') || upper.endsWith('_JP')) return 'JPY';
  if (upper.includes('-CN') || upper.endsWith('_CN')) return 'CNY';
  if (upper.includes('-RU') || upper.endsWith('_RU')) return 'RUB';
  if (upper.includes('-CH') || upper.endsWith('_CH')) return 'CHF';
  if (upper.includes('-CA') || upper.endsWith('_CA')) return 'CAD';
  if (upper.includes('-AU') || upper.endsWith('_AU')) return 'AUD';
  if (
    upper.includes('-DE') ||
    upper.includes('-FR') ||
    upper.includes('-ES') ||
    upper.includes('-IT') ||
    upper.includes('-NL')
  ) {
    return 'EUR';
  }
  return 'USD';
}

const initialLocale = detectDeviceLocale();
const initialCurrency = detectDefaultCurrency(initialLocale);

function persistCurrent(state: SettingsState) {
  void saveSettings({
    currency: state.currency,
    locale: state.locale,
    theme: state.theme,
    defaultYears: state.defaultYears,
    defaultTimeValue: state.defaultTimeValue,
    onboardingDone: state.onboardingDone,
    plan: state.plan,
  });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  currency: initialCurrency,
  locale: initialLocale,
  theme: 'system',
  defaultYears: 3,
  defaultTimeValue: initialCurrency === 'INR' ? 150 : 15,
  onboardingDone: false,
  plan: 'free',
  hydrated: false,
  hydrate: async () => {
    const stored = await loadSettings();
    set((state) => ({
      ...state,
      ...(stored ?? {}),
      hydrated: true,
    }));
  },
  setCurrency: (currency) => {
    set({ currency });
    persistCurrent(get());
  },
  setLocale: (locale) => {
    set({ locale });
    persistCurrent(get());
  },
  setTheme: (theme) => {
    set({ theme });
    persistCurrent(get());
  },
  setDefaultYears: (defaultYears) => {
    set({ defaultYears });
    persistCurrent(get());
  },
  setDefaultTimeValue: (defaultTimeValue) => {
    set({ defaultTimeValue });
    persistCurrent(get());
  },
  setOnboardingDone: (onboardingDone) => {
    set({ onboardingDone });
    persistCurrent(get());
  },
  setPlan: (plan) => {
    set({ plan });
    persistCurrent(get());
  },
}));
