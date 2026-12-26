import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';
import { formatMoney } from '@/src/engine';
import { WatchlistItem } from '@/src/engine/opportunityRadar';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface RadarPriceChartProps {
  item: WatchlistItem;
  locale: string;
}

export function RadarPriceChart({ item, locale }: RadarPriceChartProps) {
  const { colors } = useTheme();
  const points = item.history;

  if (points.length === 0) {
    return (
      <Text
        style={[
          styles.empty,
          { color: colors.textMuted, fontFamily: typography.fonts.regular },
        ]}
      >
        No price observations recorded yet.
      </Text>
    );
  }

  const prices = points.map((p) => p.price);
  const allVals = [...prices, item.targetPrice];
  if (item.maxPrice !== undefined) allVals.push(item.maxPrice);

  const minVal = Math.min(...allVals) * 0.95;
  const maxVal = Math.max(...allVals) * 1.05;
  const span = Math.max(1, maxVal - minVal);

  const width = 300;
  const height = 96;
  const padX = 12;
  const padY = 12;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toX = (idx: number) =>
    points.length === 1
      ? width / 2
      : padX + (idx / (points.length - 1)) * innerW;
  const toY = (val: number) =>
    padY + innerH - ((val - minVal) / span) * innerH;

  const polyPts = points
    .map((p, idx) => `${toX(idx)},${toY(p.price)}`)
    .join(' ');
  const targetY = toY(item.targetPrice);

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x={0} y={0} width={width} height={height} rx={6} fill="#191D1B" />
        <Line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#10B981"
          strokeWidth={1.2}
          strokeDasharray="3,3"
        />
        {points.length >= 2 ? (
          <Polyline
            points={polyPts}
            fill="none"
            stroke="#D97706"
            strokeWidth={2}
          />
        ) : null}
        {points.map((p, idx) => (
          <Circle
            key={p.id}
            cx={toX(idx)}
            cy={toY(p.price)}
            r={3.5}
            fill={p.price <= item.targetPrice ? '#10B981' : '#D97706'}
          />
        ))}
      </Svg>
      <Text
        style={[
          styles.caption,
          { color: colors.textMuted, fontFamily: typography.fonts.regular },
        ]}
      >
        {points.length} observation{points.length === 1 ? '' : 's'} · Target{' '}
        {formatMoney(item.targetPrice, item.currency, locale)} · Last:{' '}
        {points[points.length - 1].sourceLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing[1],
    borderRadius: radius.input,
    overflow: 'hidden',
  },
  empty: {
    fontSize: typography.sizes.xs,
  },
  caption: {
    fontSize: 11,
  },
});
