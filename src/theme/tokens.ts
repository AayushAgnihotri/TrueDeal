export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ColorTokens {
  primary: string;
  primaryHover: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  success: string;
  danger: string;
  warning: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
}

export const lightColors: ColorTokens = {
  primary: '#0F766E',
  primaryHover: '#115E59',
  primarySoft: '#CCFBF1',
  onPrimary: '#FFFFFF',
  accent: '#F59E0B',
  onAccent: '#0F172A',
  success: '#16A34A',
  danger: '#DC2626',
  warning: '#D97706',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
};

export const darkColors: ColorTokens = {
  primary: '#14B8A6',
  primaryHover: '#0D9488',
  primarySoft: '#134E4A',
  onPrimary: '#042F2E',
  accent: '#FBBF24',
  onAccent: '#0F172A',
  success: '#22C55E',
  danger: '#EF4444',
  warning: '#F59E0B',
  bg: '#0B1220',
  surface: '#111827',
  surfaceAlt: '#1F2937',
  border: '#334155',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
};

export const typography = {
  fonts: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
  },
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    hero: 44,
  },
  lineHeights: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 28,
    xl: 32,
    '2xl': 40,
    hero: 52,
  },
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
  12: 48,
} as const;

export const radius = {
  input: 8,
  card: 12,
  pill: 999,
} as const;

export const layout = {
  minTouchTarget: 44,
  minSupportedWidth: 320,
  tabletBreakpoint: 768,
  desktopBreakpoint: 1024,
  maxContentWidth: 1120,
} as const;

export const motion = {
  fastMs: 150,
  normalMs: 250,
} as const;
