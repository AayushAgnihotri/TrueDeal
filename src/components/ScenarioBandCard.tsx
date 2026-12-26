import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  formatMoney,
  RobustnessResult,
  ScenarioRange,
  SensitivityRankItem,
} from '@/src/engine';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { Pill } from './Pill';

interface ScenarioBandCardProps {
  scenarios: ScenarioRange | null;
  robustness: RobustnessResult | null;
  sensitivityRank: SensitivityRankItem[];
  currency: string;
  locale: string;
}

export function ScenarioBandCard({
  scenarios,
  robustness,
  sensitivityRank,
  currency,
  locale,
}: ScenarioBandCardProps) {
  const { colors } = useTheme();
  const maxImpact = Math.max(
    ...sensitivityRank.map((r) => r.impactRange),
    1,
  );

  if (!scenarios && !robustness && sensitivityRank.length === 0) {
    return null;
  }

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.tag,
            { color: colors.primary, fontFamily: typography.fonts.semibold },
          ]}
        >
          SCENARIO & ROBUSTNESS
        </Text>
        {robustness ? (
          <Pill
            label={`${robustness.level} (${robustness.score}/100)`}
            tone={
              robustness.level === 'Robust'
                ? 'success'
                : robustness.level === 'Moderate'
                  ? 'primary'
                  : 'danger'
            }
          />
        ) : null}
      </View>

      {robustness ? (
        <Text
          style={[
            styles.summary,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {robustness.summary}
        </Text>
      ) : null}

      {scenarios ? (
        <View style={styles.bandRow}>
          <View
            style={[
              styles.bandCell,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.cellLabel,
                { color: colors.success, fontFamily: typography.fonts.semibold },
              ]}
            >
              BEST CASE
            </Text>
            <Text
              style={[
                styles.cellVal,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              {formatMoney(scenarios.best, currency, locale)}
            </Text>
          </View>

          <View
            style={[
              styles.bandCell,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.cellLabel,
                { color: colors.primary, fontFamily: typography.fonts.semibold },
              ]}
            >
              EXPECTED
            </Text>
            <Text
              style={[
                styles.cellVal,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              {formatMoney(scenarios.expected, currency, locale)}
            </Text>
          </View>

          <View
            style={[
              styles.bandCell,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.cellLabel,
                { color: colors.danger, fontFamily: typography.fonts.semibold },
              ]}
            >
              WORST CASE
            </Text>
            <Text
              style={[
                styles.cellVal,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              {formatMoney(scenarios.worst, currency, locale)}
            </Text>
          </View>
        </View>
      ) : null}

      {sensitivityRank.length > 0 ? (
        <View style={styles.rankStack}>
          <Text
            style={[
              styles.rankTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Top Sensitivity Drivers (±10% swing)
          </Text>
          {sensitivityRank.slice(0, 3).map((item) => {
            const pct = Math.max(
              8,
              Math.round((item.impactRange / maxImpact) * 100),
            );
            return (
              <View key={item.key} style={styles.rankRow}>
                <View style={styles.rankTop}>
                  <Text
                    style={[
                      styles.rankLabel,
                      {
                        color: colors.textMuted,
                        fontFamily: typography.fonts.medium,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.rankVal,
                      {
                        color: colors.text,
                        fontFamily: typography.fonts.semibold,
                      },
                    ]}
                  >
                    ±{formatMoney(item.impactRange / 2, currency, locale)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.track,
                    { backgroundColor: colors.surfaceAlt },
                  ]}
                >
                  <View
                    style={[
                      styles.fill,
                      { width: `${pct}%`, backgroundColor: colors.accent },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  summary: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  bandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  bandCell: {
    flex: 1,
    minWidth: 100,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    gap: 2,
  },
  cellLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  cellVal: {
    fontSize: typography.sizes.md,
    fontVariant: ['tabular-nums'],
  },
  rankStack: {
    gap: spacing[2],
    marginTop: spacing[1],
  },
  rankTitle: {
    fontSize: typography.sizes.sm,
  },
  rankRow: {
    gap: 4,
  },
  rankTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rankLabel: {
    fontSize: typography.sizes.xs,
  },
  rankVal: {
    fontSize: typography.sizes.xs,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
  },
});
