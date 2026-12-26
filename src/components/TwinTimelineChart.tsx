import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';
import { formatMoney } from '@/src/engine';
import {
  AlternativeProjection,
  LifeEvent,
  TwinGranularity,
} from '@/src/engine/decisionTwin';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { SliderField } from './SliderField';

interface TwinTimelineChartProps {
  projections: AlternativeProjection[];
  stressedProjections?: AlternativeProjection[] | null;
  events: LifeEvent[];
  granularity: TwinGranularity;
  selectedMonth: number;
  onSelectMonth: (month: number) => void;
  currency: string;
  locale: string;
}

const LINE_COLORS = ['#10B981', '#D97706', '#60A5FA', '#F472B6', '#A78BFA'];

export function TwinTimelineChart({
  projections,
  stressedProjections,
  events,
  granularity,
  selectedMonth,
  onSelectMonth,
  currency,
  locale,
}: TwinTimelineChartProps) {
  const { colors } = useTheme();
  const totalMonths = projections[0]?.points.length ?? 12;
  const step = granularity === 'annual' ? 12 : 1;
  const clampedMonth = Math.max(1, Math.min(totalMonths, selectedMonth));

  // Gather all cumulative cash flow values to scale Y axis
  const allValues: number[] = [];
  for (const proj of projections) {
    for (const pt of proj.points) {
      if (pt.cumulativeCashFlow !== null) allValues.push(pt.cumulativeCashFlow);
    }
  }
  if (stressedProjections) {
    for (const proj of stressedProjections) {
      for (const pt of proj.points) {
        if (pt.cumulativeCashFlow !== null) allValues.push(pt.cumulativeCashFlow);
      }
    }
  }

  const hasData = allValues.length > 0;
  const minVal = hasData ? Math.min(0, ...allValues) : 0;
  const maxVal = hasData ? Math.max(100, ...allValues) : 100;
  const span = Math.max(1, maxVal - minVal);

  const width = 340;
  const height = 160;
  const padX = 12;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toX = (month: number) =>
    padX + ((month - 1) / Math.max(1, totalMonths - 1)) * innerW;
  const toY = (val: number) =>
    padY + innerH - ((val - minVal) / span) * innerH;

  const zeroY = toY(0);
  const selectedX = toX(clampedMonth);

  return (
    <Card variant="instrument" style={styles.card}>
      <View style={styles.header}>
        <Text
          style={[
            styles.tag,
            { color: colors.accent, fontFamily: typography.fonts.semibold },
          ]}
        >
          CUMULATIVE CASH FLOW TRAJECTORY ({granularity.toUpperCase()})
        </Text>
        <Text
          style={[
            styles.periodBadge,
            {
              color: colors.textOnInstrument,
              fontFamily: typography.fonts.bold,
            },
          ]}
        >
          {granularity === 'annual'
            ? `Year ${Math.ceil(clampedMonth / 12)} (Mo ${clampedMonth})`
            : `Month ${clampedMonth}`}
        </Text>
      </View>

      {!hasData ? (
        <Text
          style={[
            styles.emptyNote,
            {
              color: colors.textMutedOnInstrument,
              fontFamily: typography.fonts.regular,
            },
          ]}
        >
          Enter monthly income and expenses in the Baseline tab to render the
          trajectory chart.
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
            {/* Zero line */}
            <Line
              x1={padX}
              y1={zeroY}
              x2={width - padX}
              y2={zeroY}
              stroke="#333A36"
              strokeWidth={1}
              strokeDasharray="3,3"
            />
            {/* Selected month cursor */}
            <Line
              x1={selectedX}
              y1={padY}
              x2={selectedX}
              y2={height - padY}
              stroke={colors.accent}
              strokeWidth={1.5}
              strokeDasharray="2,2"
            />
            {/* Life event markers */}
            {events.map((ev) => {
              if (ev.startMonth < 1 || ev.startMonth > totalMonths) return null;
              return (
                <Circle
                  key={ev.id}
                  cx={toX(ev.startMonth)}
                  cy={padY + 4}
                  r={3.5}
                  fill={colors.accent}
                />
              );
            })}
            {/* Alternative lines */}
            {projections.map((proj, idx) => {
              const pts = proj.points
                .filter((p) => p.cumulativeCashFlow !== null)
                .map((p) => `${toX(p.month)},${toY(p.cumulativeCashFlow ?? 0)}`)
                .join(' ');
              if (!pts) return null;
              return (
                <Polyline
                  key={proj.alternativeId}
                  points={pts}
                  fill="none"
                  stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                  strokeWidth={2.2}
                />
              );
            })}
            {/* Stressed lines (dashed) */}
            {stressedProjections?.map((proj, idx) => {
              const pts = proj.points
                .filter((p) => p.cumulativeCashFlow !== null)
                .map((p) => `${toX(p.month)},${toY(p.cumulativeCashFlow ?? 0)}`)
                .join(' ');
              if (!pts) return null;
              return (
                <Polyline
                  key={`stress-${proj.alternativeId}`}
                  points={pts}
                  fill="none"
                  stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                  strokeWidth={1.5}
                  strokeDasharray="4,4"
                  opacity={0.65}
                />
              );
            })}
          </Svg>
        </View>
      )}

      <SliderField
        label="Inspect Period"
        value={clampedMonth}
        onChangeValue={onSelectMonth}
        min={granularity === 'annual' ? Math.min(12, totalMonths) : 1}
        max={totalMonths}
        step={step}
        suffix="mo"
      />

      {/* Selected month breakdown */}
      <View style={styles.inspectorList}>
        {projections.map((proj, idx) => {
          const pt =
            proj.points[clampedMonth - 1] ??
            proj.points[proj.points.length - 1];
          if (!pt) return null;
          return (
            <View
              key={proj.alternativeId}
              style={[
                styles.inspectorRow,
                { backgroundColor: '#1E2220', borderColor: '#2E3330' },
              ]}
            >
              <View style={styles.dotTitle}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] },
                  ]}
                />
                <Text
                  style={[
                    styles.altTitle,
                    {
                      color: colors.textOnInstrument,
                      fontFamily: typography.fonts.semibold,
                    },
                  ]}
                >
                  {proj.alternativeName}
                </Text>
              </View>
              <Text
                style={[
                  styles.metricsText,
                  {
                    color: colors.textMutedOnInstrument,
                    fontFamily: typography.fonts.regular,
                  },
                ]}
              >
                Income: {formatMoney(pt.income, currency, locale)} · Expenses:{' '}
                {formatMoney(pt.expenses, currency, locale)}
                {pt.debtRepayment !== null
                  ? ` · Debt Paid: ${formatMoney(pt.debtRepayment, currency, locale)}`
                  : ''}
              </Text>
              <Text
                style={[
                  styles.metricsText,
                  {
                    color: colors.textOnInstrument,
                    fontFamily: typography.fonts.medium,
                  },
                ]}
              >
                Cum. Cash Flow:{' '}
                {formatMoney(pt.cumulativeCashFlow, currency, locale)}
                {pt.savingsBalance !== null
                  ? ` · Savings: ${formatMoney(pt.savingsBalance, currency, locale)}`
                  : ''}
                {pt.netFinancialPosition !== null
                  ? ` · Net Pos: ${formatMoney(pt.netFinancialPosition, currency, locale)}`
                  : ''}
              </Text>
            </View>
          );
        })}
      </View>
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
    gap: spacing[2],
  },
  tag: {
    fontSize: 10,
    letterSpacing: 0.9,
    flex: 1,
  },
  periodBadge: {
    fontSize: typography.sizes.sm,
  },
  emptyNote: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  svgWrap: {
    width: '100%',
    borderRadius: radius.input,
    overflow: 'hidden',
  },
  inspectorList: {
    gap: spacing[2],
  },
  inspectorRow: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    gap: 4,
  },
  dotTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  altTitle: {
    fontSize: typography.sizes.sm,
  },
  metricsText: {
    fontSize: typography.sizes.xs,
    fontVariant: ['tabular-nums'],
  },
});
