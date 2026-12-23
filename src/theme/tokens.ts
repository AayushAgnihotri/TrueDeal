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
  primary: '#0E4D44',
  primaryHover: '#093832',
  primarySoft: '#D8E7E3',
  onPrimary: '#F6F4EF',
  accent: '#C97A16',
  onAccent: '#141615',
  metallic: '#8C9490',
  metallicBorder: '#C7CCC8',
  success: '#156A43',
  danger: '#B92B27',
  warning: '#B45309',
  bg: '#F6F4EF',
  surface: '#FFFFFF',
  surfaceAlt: '#ECE8DF',
  surfaceInstrument: '#161918',
  border: '#D6D1C6',
  text: '#141615',
  textMuted: '#5C615E',
  textOnInstrument: '#F4F2EC',
  textMutedOnInstrument: '#9CA39F',
};

export const darkColors: ColorTokens = {
  primary: '#228B7A',
  primaryHover: '#1A7263',
  primarySoft: '#13342E',
  onPrimary: '#F6F4EF',
  accent: '#E09124',
  onAccent: '#111312',
  metallic: '#8C9490',
  metallicBorder: '#3B413D',
  success: '#2EA067',
  danger: '#E0524D',
  warning: '#E09124',
  bg: '#111312',
  surface: '#191C1A',
  surfaceAlt: '#232724',
  surfaceInstrument: '#0B0C0C',
  border: '#2E3330',
  text: '#F3F1EC',
  textMuted: '#989E9A',
  textOnInstrument: '#F3F1EC',
  textMutedOnInstrument: '#989E9A',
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
  maxContentWidth: 1120,
} as const;

export const motion = {
  fastMs: 150,
  normalMs: 250,
} as const;
