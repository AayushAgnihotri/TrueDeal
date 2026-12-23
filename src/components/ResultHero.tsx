import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { WinnerBadge } from './Pill';

export interface StatTileItem {
  label: string;
  value: string;
}

interface ResultHeroProps {
  heroLabel: string;
  heroValue: string;
  winnerLabel?: string;
  stats: StatTileItem[];
}

export function ResultHero({
  heroLabel,
  heroValue,
  winnerLabel,
  stats,
}: ResultHeroProps) {
  const { colors } = useTheme();

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <Text
          style={[
            styles.label,
            { color: colors.textMuted, fontFamily: typography.fonts.medium },
          ]}
        >
          {heroLabel}
        </Text>
        {winnerLabel ? <WinnerBadge label={winnerLabel} /> : null}
      </View>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.heroNumber,
          { color: colors.text, fontFamily: typography.fonts.bold },
        ]}
      >
        {heroValue}
      </Text>

      {stats.length > 0 ? (
        <View style={styles.statsGrid}>
          {stats.map((stat) => (
            <View
              key={stat.label}
              style={[
                styles.statTile,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.statLabel,
                  { color: colors.textMuted, fontFamily: typography.fonts.regular },
                ]}
              >
                {stat.label}
              </Text>
              <Text
                style={[
                  styles.statValue,
                  { color: colors.text, fontFamily: typography.fonts.semibold },
                ]}
              >
                {stat.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  label: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  heroNumber: {
    fontSize: typography.sizes.hero,
    lineHeight: typography.lineHeights.hero,
    fontVariant: ['tabular-nums'],
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  statTile: {
    flex: 1,
    minWidth: 120,
    padding: spacing[3],
    borderRadius: radius.input,
    borderWidth: 1,
    gap: 2,
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  statValue: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
    fontVariant: ['tabular-nums'],
  },
});
