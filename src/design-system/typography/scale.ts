import { Platform, TextStyle } from 'react-native';
import { typography } from '@/src/theme/tokens';

export const tabularNumericStyle: TextStyle = Platform.select({
  web: { fontVariant: ['tabular-nums'] },
  default: { fontVariant: ['tabular-nums'] },
});

export const dsTypography = {
  displayOversized: {
    fontFamily: typography.fonts.bold,
    fontSize: 60,
    lineHeight: 62,
    letterSpacing: -2.0,
  },
  displayHero: {
    fontFamily: typography.fonts.bold,
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -1.4,
  },
  editorialTitle: {
    fontFamily: typography.fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
  },
  sectionTitle: {
    fontFamily: typography.fonts.semibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  metricLarge: {
    fontFamily: typography.fonts.bold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
    ...tabularNumericStyle,
  },
  metricMedium: {
    fontFamily: typography.fonts.bold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.4,
    ...tabularNumericStyle,
  },
  eyebrow: {
    fontFamily: typography.fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase' as const,
  },
  body: {
    fontFamily: typography.fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: typography.fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
} as const;
