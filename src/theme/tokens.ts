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
  primary: '#114B3E',
  primaryHover: '#0A352C',
  primarySoft: '#DCEAE4',
  onPrimary: '#F7F4ED',
  accent: '#C8831A',
  onAccent: '#141716',
  metallic: '#6E7572',
  metallicBorder: '#C9C4B8',
  success: '#176B47',
  danger: '#C44536',
  warning: '#C8831A',
  bg: '#F7F4ED',
  surface: '#FCFBF8',
  surfaceAlt: '#ECE7DC',
  surfaceInstrument: '#141917',
  border: '#DDD6C8',
  text: '#141716',
  textMuted: '#5B625E',
  textOnInstrument: '#F5F2EA',
  textMutedOnInstrument: '#9AA39E',
};

export const darkColors: ColorTokens = {
  primary: '#2A8F76',
  primaryHover: '#227762',
  primarySoft: '#132F28',
  onPrimary: '#F7F4ED',
  accent: '#E09F3E',
  onAccent: '#111413',
  metallic: '#9DA3A0',
  metallicBorder: '#353C39',
  success: '#34A874',
  danger: '#E05A47',
  warning: '#E09F3E',
  bg: '#111413',
  surface: '#171C1A',
  surfaceAlt: '#202623',
  surfaceInstrument: '#0D1110',
  border: '#2B322F',
  text: '#F3F0E8',
  textMuted: '#99A19D',
  textOnInstrument: '#F5F2EA',
  textMutedOnInstrument: '#99A19D',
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
