import { create } from 'zustand';
import { ThemeMode } from '@/src/theme/tokens';

export interface SettingsState {
  currency: string;
  locale: string;
  theme: ThemeMode;
  defaultYears: number;
  onboardingDone: boolean;
  setCurrency: (currency: string) => void;
  setLocale: (locale: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setDefaultYears: (years: number) => void;
  setOnboardingDone: (done: boolean) => void;
  hydrateSettings: (partial: Partial<SettingsState>) => void;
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

export const useSettingsStore = create<SettingsState>((set) => ({
  currency: initialCurrency,
  locale: initialLocale,
  theme: 'system',
  defaultYears: 3,
  onboardingDone: false,
  setCurrency: (currency) => set({ currency }),
  setLocale: (locale) => set({ locale }),
  setTheme: (theme) => set({ theme }),
  setDefaultYears: (defaultYears) => set({ defaultYears }),
  setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
  hydrateSettings: (partial) => set((state) => ({ ...state, ...partial })),
}));
