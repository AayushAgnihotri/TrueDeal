import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';
import { formatMoney } from '@/src/engine';
import {
  LifeMapDecisionEntry,
  LifeMapMonthlyPoint,
} from '@/src/engine/lifeMap';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { SliderField } from './SliderField';

interface LifeMapChartProps {
  points: LifeMapMonthlyPoint[];
  entries: LifeMapDecisionEntry[];
  selectedMonth: number;
  onSelectMonth: (month: number) => void;
  currency: string;
  locale: string;
}

export function LifeMapChart({
  points,
  entries,
  selectedMonth,
  onSelectMonth,
  currency,
  locale,
}: LifeMapChartProps) {
  const { colors } = useTheme();
  const totalMonths = points.length || 12;
  const clampedMonth = Math.max(1, Math.min(totalMonths, selectedMonth));

  const values: number[] = [];
  for (const p of points) {
    if (p.savingsBalance !== null) values.push(p.savingsBalance);
    if (p.netCashFlow !== null) values.push(p.netCashFlow);
  }

  const hasData = values.length > 0;
  const minVal = hasData ? Math.min(0, ...values) : 0;
  const maxVal = hasData ? Math.max(100, ...values) : 100;
  const span = Math.max(1, maxVal - minVal);

  const width = 340;
  const height = 160;
  const padX = 12;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toX = (m: number) =>
    padX + ((m - 1) / Math.max(1, totalMonths - 1)) * innerW;
  const toY = (v: number) =>
    padY + innerH - ((v - minVal) / span) * innerH;

  const savingsPts = points
    .filter((p) => p.savingsBalance !== null)
    .map((p) => `${toX(p.month)},${toY(p.savingsBalance ?? 0)}`)
    .join(' ');
  const netPts = points
    .filter((p) => p.netCashFlow !== null)
    .map((p) => `${toX(p.month)},${toY(p.netCashFlow ?? 0)}`)
    .join(' ');

  const currentPt = points[clampedMonth - 1] ?? points[points.length - 1];

  return (
    <Card variant="instrument" style={styles.card}>
      <View style={styles.header}>
        <Text
          style={[
            styles.tag,
            { color: colors.accent, fontFamily: typography.fonts.semibold },
          ]}
        >
          COMBINED PORTFOLIO TRAJECTORY
        </Text>
        <Text
          style={[
            styles.badge,
            { color: colors.textOnInstrument, fontFamily: typography.fonts.bold },
          ]}
        >
          Month {clampedMonth}
        </Text>
      </View>

      {!hasData ? (
        <Text
          style={[
            styles.note,
            {
              color: colors.textMutedOnInstrument,
              fontFamily: typography.fonts.regular,
            },
          ]}
        >
          Enter baseline income and expenses to project combined savings and
          monthly cash flow.
        </Text>
      ) : (
        <View style={styles.svgWrap}>
          <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
            <Rect
              x={0}
              y={0}
              width={width}
              height={height}
              rx={8}
              fill="#191D1B"
            />
            <Line
              x1={padX}
              y1={toY(0)}
              x2={width - padX}
              y2={toY(0)}
              stroke="#333A36"
              strokeWidth={1}
              strokeDasharray="3,3"
            />
            <Line
              x1={toX(clampedMonth)}
              y1={padY}
              x2={toX(clampedMonth)}
              y2={height - padY}
              stroke={colors.accent}
              strokeWidth={1.5}
              strokeDasharray="2,2"
            />
            {entries.map((entry) => {
              if (
                entry.status === 'rejected' ||
                entry.status === 'cancelled' ||
                entry.startMonth < 1 ||
                entry.startMonth > totalMonths
              ) {
                return null;
              }
              return (
                <Circle
                  key={entry.id}
                  cx={toX(entry.startMonth)}
                  cy={padY + 4}
                  r={3.5}
                  fill={colors.accent}
                />
              );
            })}
            {savingsPts ? (
              <Polyline
                points={savingsPts}
                fill="none"
                stroke="#10B981"
                strokeWidth={2.3}
              />
            ) : null}
            {netPts ? (
              <Polyline
                points={netPts}
                fill="none"
                stroke="#D97706"
                strokeWidth={1.8}
              />
            ) : null}
          </Svg>
        </View>
      )}

      <SliderField
        label="Inspect Month"
        value={clampedMonth}
        onChangeValue={onSelectMonth}
        min={1}
        max={totalMonths}
        step={1}
        suffix="mo"
      />

      {currentPt ? (
        <View
          style={[
            styles.inspector,
            { backgroundColor: '#1E2220', borderColor: '#2E3330' },
          ]}
        >
          <Text
            style={[
              styles.metrics,
              {
                color: colors.textMutedOnInstrument,
                fontFamily: typography.fonts.regular,
              },
            ]}
          >
            Income: {formatMoney(currentPt.income, currency, locale)} ·
            Recurring: {formatMoney(currentPt.recurringCommitments, currency, locale)} ·
            One-time: {formatMoney(currentPt.oneTimeExpenses, currency, locale)}
          </Text>
          <Text
            style={[
              styles.metrics,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.semibold,
              },
            ]}
          >
            Net Cash Flow: {formatMoney(currentPt.netCashFlow, currency, locale)} ·
            Savings: {formatMoney(currentPt.savingsBalance, currency, locale)}
            {currentPt.netFinancialPosition !== null
              ? ` · Net Pos: ${formatMoney(currentPt.netFinancialPosition, currency, locale)}`
              : ''}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tag: {
    fontSize: 10,
    letterSpacing: 0.9,
  },
  badge: {
    fontSize: typography.sizes.sm,
  },
  note: {
    fontSize: typography.sizes.xs,
  },
  svgWrap: {
    width: '100%',
    borderRadius: radius.input,
    overflow: 'hidden',
  },
  inspector: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    gap: 4,
  },
  metrics: {
    fontSize: typography.sizes.xs,
    fontVariant: ['tabular-nums'],
  },
});
