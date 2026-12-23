import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { CumulativePoint } from '@/src/engine';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface CumulativeLineChartProps {
  labelA: string;
  labelB: string;
  seriesA: CumulativePoint[];
  seriesB: CumulativePoint[];
  crossoverMonth: number | null;
}

export function CumulativeLineChart({
  labelA,
  labelB,
  seriesA,
  seriesB,
  crossoverMonth,
}: CumulativeLineChartProps) {
  const { colors } = useTheme();
  const width = 320;
  const height = 160;
  const pad = 16;

  const allCosts = [...seriesA, ...seriesB].map((p) => p.cost);
  const minCost = Math.min(...allCosts, 0);
  const maxCost = Math.max(...allCosts, 1);
  const maxMonth = Math.max(
    seriesA[seriesA.length - 1]?.month ?? 1,
    seriesB[seriesB.length - 1]?.month ?? 1,
    1,
  );

  const toX = (m: number) =>
    pad + (m / maxMonth) * (width - pad * 2);
  const toY = (c: number) =>
    height - pad - ((c - minCost) / Math.max(maxCost - minCost, 1)) * (height - pad * 2);

  const pointsA = seriesA.map((p) => `${toX(p.month)},${toY(p.cost)}`).join(' ');
  const pointsB = seriesB.map((p) => `${toX(p.month)},${toY(p.cost)}`).join(' ');

  const crossX =
    crossoverMonth !== null && crossoverMonth > 0 && crossoverMonth <= maxMonth
      ? toX(crossoverMonth)
      : null;

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          stroke={colors.border}
          strokeWidth={1}
        />
        <Line
          x1={pad}
          y1={pad}
          x2={pad}
          y2={height - pad}
          stroke={colors.border}
          strokeWidth={1}
        />
        {crossX !== null ? (
          <Line
            x1={crossX}
            y1={pad}
            x2={crossX}
            y2={height - pad}
            stroke={colors.accent}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
        ) : null}
        <Polyline
          points={pointsA}
          fill="none"
          stroke={colors.primary}
          strokeWidth={2.5}
        />
        <Polyline
          points={pointsB}
          fill="none"
          stroke={colors.textMuted}
          strokeWidth={2.5}
        />
        {crossX !== null ? (
          <Circle
            cx={crossX}
            cy={toY(
              seriesA[Math.min(Math.round(crossoverMonth ?? 0), seriesA.length - 1)]
                ?.cost ?? minCost,
            )}
            r={4.5}
            fill={colors.accent}
          />
        ) : null}
      </Svg>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: colors.primary }]} />
          <Text
            style={[
              styles.legendText,
              { color: colors.text, fontFamily: typography.fonts.medium },
            ]}
          >
            {labelA}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: colors.textMuted }]} />
          <Text
            style={[
              styles.legendText,
              { color: colors.text, fontFamily: typography.fonts.medium },
            ]}
          >
            {labelB}
          </Text>
        </View>
        {crossX !== null ? (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: colors.accent }]} />
            <Text
              style={[
                styles.legendText,
                { color: colors.accent, fontFamily: typography.fonts.semibold },
              ]}
            >
              Break-even ({Math.round(crossoverMonth ?? 0)} mo)
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing[2],
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[4],
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  swatch: {
    width: 12,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    fontSize: typography.sizes.xs,
  },
});
