export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ColorTokens {
  primary: string;
  primaryHover: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  metallic: string;
  metallicBorder: string;
  success: string;
  danger: string;
  warning: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceInstrument: string;
  border: string;
  text: string;
  textMuted: string;
  textOnInstrument: string;
  textMutedOnInstrument: string;
}

export const lightColors: ColorTokens = {
  primary: '#E47411',
  primaryHover: '#C9630A',
  primarySoft: '#F2E4C8',
  onPrimary: '#020202',
  accent: '#E47411',
  onAccent: '#020202',
  metallic: '#B2BAB5',
  metallicBorder: '#D8D1A8',
  success: '#176B47',
  danger: '#C43E2B',
  warning: '#E47411',
  bg: '#F9F7DB',
  surface: '#FCFBE9',
  surfaceAlt: '#EFEBC7',
  surfaceInstrument: '#020202',
  border: '#D8D1A8',
  text: '#020202',
  textMuted: '#4C544F',
  textOnInstrument: '#F9F7DB',
  textMutedOnInstrument: '#B2BAB5',
};

export const darkColors: ColorTokens = {
  primary: '#E47411',
  primaryHover: '#F08526',
  primarySoft: '#2A1B0C',
  onPrimary: '#020202',
  accent: '#E47411',
  onAccent: '#020202',
  metallic: '#B2BAB5',
  metallicBorder: '#2A2F2C',
  success: '#2E8B67',
  danger: '#E55A47',
  warning: '#E47411',
  bg: '#020202',
  surface: '#0D0E0D',
  surfaceAlt: '#161816',
  surfaceInstrument: '#080908',
  border: '#262A27',
  text: '#F9F7DB',
  textMuted: '#B2BAB5',
  textOnInstrument: '#F9F7DB',
  textMutedOnInstrument: '#B2BAB5',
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
    display: 56,
  },
  lineHeights: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 28,
    xl: 30,
    '2xl': 38,
    hero: 48,
    display: 60,
  },
  tracking: {
    tight: -1.2,
    snug: -0.6,
    normal: 0,
    wide: 1.2,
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
  sharp: 4,
  input: 6,
  card: 8,
  pill: 999,
} as const;

export const layout = {
  minTouchTarget: 44,
  minSupportedWidth: 320,
  tabletBreakpoint: 768,
  desktopBreakpoint: 1024,
  maxContentWidth: 1680,
} as const;

export const motion = {
  fastMs: 150,
  normalMs: 250,
} as const;
