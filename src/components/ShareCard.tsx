import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Calculator } from 'lucide-react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { WinnerBadge } from './Pill';

interface ShareCardProps {
  title: string;
  headlineLabel: string;
  headlineValue: string;
  insight: string;
  winnerLabel?: string;
}

export function ShareCard({
  title,
  headlineLabel,
  headlineValue,
  insight,
  winnerLabel,
}: ShareCardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.brandRow}>
        <View
          style={[
            styles.logoBox,
            { backgroundColor: colors.primarySoft },
          ]}
        >
          <Calculator size={16} color={colors.primary} />
        </View>
        <Text
          style={[
            styles.brandName,
            { color: colors.primary, fontFamily: typography.fonts.bold },
          ]}
        >
          TrueDeal
        </Text>
      </View>

      <View style={styles.body}>
        <Text
          style={[
            styles.title,
            { color: colors.textMuted, fontFamily: typography.fonts.semibold },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            styles.headlineLabel,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {headlineLabel}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            styles.headlineValue,
            { color: colors.text, fontFamily: typography.fonts.bold },
          ]}
        >
          {headlineValue}
        </Text>
        {winnerLabel ? <WinnerBadge label={winnerLabel} /> : null}
        <Text
          style={[
            styles.insight,
            { color: colors.text, fontFamily: typography.fonts.medium },
          ]}
        >
          {insight}
        </Text>
      </View>

      <Text
        style={[
          styles.footer,
          { color: colors.textMuted, fontFamily: typography.fonts.regular },
        ]}
      >
        Calculated with TrueDeal · Know the real cost.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[6],
    gap: spacing[4],
    aspectRatio: 4 / 5,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  logoBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: typography.sizes.md,
  },
  body: {
    gap: spacing[2],
  },
  title: {
    fontSize: typography.sizes.md,
  },
  headlineLabel: {
    fontSize: typography.sizes.xs,
    marginTop: spacing[2],
  },
  headlineValue: {
    fontSize: typography.sizes['2xl'],
    fontVariant: ['tabular-nums'],
  },
  insight: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
    marginTop: spacing[2],
  },
  footer: {
    fontSize: typography.sizes.xs,
  },
});
