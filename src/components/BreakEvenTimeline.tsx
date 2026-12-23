import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { CumulativePoint, formatDurationMonths, formatMoney } from '@/src/engine';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Pill } from './Pill';

interface BreakEvenTimelineProps {
  labelA: string;
  labelB: string;
  seriesA: CumulativePoint[];
  seriesB: CumulativePoint[];
  crossoverMonth: number | null;
  currency: string;
  locale: string;
}

export function BreakEvenTimeline({
  labelA,
  labelB,
  seriesA,
  seriesB,
  crossoverMonth,
  currency,
  locale,
}: BreakEvenTimelineProps) {
  const { colors } = useTheme();
  const maxMonth = Math.max(
    seriesA[seriesA.length - 1]?.month ?? 1,
    seriesB[seriesB.length - 1]?.month ?? 1,
    1,
  );

  const [selectedMonth, setSelectedMonth] = useState(maxMonth);
  const clampedMonth = Math.min(maxMonth, Math.max(0, Math.round(selectedMonth)));

  const costA = seriesA[clampedMonth]?.cost ?? 0;
  const costB = seriesB[clampedMonth]?.cost ?? 0;

  const cheaperAtSelected =
    costA < costB ? labelA : costB < costA ? labelB : 'Tie';

  const width = 320;
  const height = 150;
  const pad = 16;

  const allCosts = [...seriesA, ...seriesB].map((p) => p.cost);
  const minCost = Math.min(...allCosts, 0);
  const maxCost = Math.max(...allCosts, 1);

  const toX = (m: number) => pad + (m / maxMonth) * (width - pad * 2);
  const toY = (c: number) =>
    height -
    pad -
    ((c - minCost) / Math.max(maxCost - minCost, 1)) * (height - pad * 2);

  const pointsA = seriesA.map((p) => `${toX(p.month)},${toY(p.cost)}`).join(' ');
  const pointsB = seriesB.map((p) => `${toX(p.month)},${toY(p.cost)}`).join(' ');

  const cursorX = toX(clampedMonth);
  const crossX =
    crossoverMonth !== null && crossoverMonth > 0 && crossoverMonth <= maxMonth
      ? toX(crossoverMonth)
      : null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceInstrument,
          borderColor: colors.metallicBorder,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.tag,
            { color: colors.accent, fontFamily: typography.fonts.semibold },
          ]}
        >
          BREAK-EVEN TIMELINE
        </Text>
        <Pill
          label={
            cheaperAtSelected === 'Tie'
              ? 'Equal cost'
              : `${cheaperAtSelected} cheaper`
          }
          tone="accent"
        />
      </View>

      <View style={styles.readoutRow}>
        <View style={styles.readoutItem}>
          <Text
            style={[
              styles.readoutLabel,
              {
                color: colors.textMutedOnInstrument,
                fontFamily: typography.fonts.regular,
              },
            ]}
          >
            Period
          </Text>
          <Text
            style={[
              styles.readoutVal,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {formatDurationMonths(clampedMonth)}
          </Text>
        </View>
        <View style={styles.readoutItem}>
          <Text
            style={[
              styles.readoutLabel,
              { color: colors.primary, fontFamily: typography.fonts.semibold },
            ]}
          >
            {labelA}
          </Text>
          <Text
            style={[
              styles.readoutVal,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {formatMoney(costA, currency, locale)}
          </Text>
        </View>
        <View style={styles.readoutItem}>
          <Text
            style={[
              styles.readoutLabel,
              { color: colors.metallic, fontFamily: typography.fonts.semibold },
            ]}
          >
            {labelB}
          </Text>
          <Text
            style={[
              styles.readoutVal,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {formatMoney(costB, currency, locale)}
          </Text>
        </View>
      </View>

      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          stroke="#2E3330"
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
        <Line
          x1={cursorX}
          y1={pad}
          x2={cursorX}
          y2={height - pad}
          stroke={colors.textOnInstrument}
          strokeWidth={1.5}
        />
        <Polyline
          points={pointsA}
          fill="none"
          stroke={colors.primary}
          strokeWidth={2.5}
        />
        <Polyline
          points={pointsB}
          fill="none"
          stroke={colors.metallic}
          strokeWidth={2.5}
        />
        <Circle cx={cursorX} cy={toY(costA)} r={4.5} fill={colors.primary} />
        <Circle cx={cursorX} cy={toY(costB)} r={4.5} fill={colors.metallic} />
        {crossX !== null ? (
          <Circle
            cx={crossX}
            cy={toY(
              seriesA[Math.min(Math.round(crossoverMonth ?? 0), seriesA.length - 1)]
                ?.cost ?? minCost,
            )}
            r={5}
            fill={colors.accent}
          />
        ) : null}
      </Svg>

      <View style={styles.scrubber}>
        <Slider
          minimumValue={0}
          maximumValue={maxMonth}
          step={1}
          value={clampedMonth}
          onValueChange={setSelectedMonth}
          minimumTrackTintColor={colors.accent}
          maximumTrackTintColor="#2E3330"
          thumbTintColor={colors.accent}
          accessibilityLabel="Scrub break-even timeline month"
          style={styles.slider}
        />
        <View style={styles.scrubberLabels}>
          <Text
            style={[
              styles.scrubText,
              { color: colors.textMutedOnInstrument },
            ]}
          >
            Start (0 mo)
          </Text>
          {crossoverMonth !== null ? (
            <Text style={[styles.scrubText, { color: colors.accent }]}>
              Flip: {Math.round(crossoverMonth)} mo
            </Text>
          ) : null}
          <Text
            style={[
              styles.scrubText,
              { color: colors.textMutedOnInstrument },
            ]}
          >
            End ({maxMonth} mo)
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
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
  readoutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  readoutItem: {
    flex: 1,
    minWidth: 90,
    gap: 2,
  },
  readoutLabel: {
    fontSize: 11,
  },
  readoutVal: {
    fontSize: typography.sizes.sm,
    fontVariant: ['tabular-nums'],
  },
  scrubber: {
    gap: 2,
  },
  slider: {
    width: '100%',
    height: 36,
  },
  scrubberLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scrubText: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
