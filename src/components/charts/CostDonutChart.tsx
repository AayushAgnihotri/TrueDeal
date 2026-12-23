import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export interface DonutSlice {
  label: string;
  value: number;
  formattedValue: string;
}

interface CostDonutChartProps {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
}

const SLICE_PALETTE = ['#0F766E', '#14B8A6', '#F59E0B', '#64748B', '#0284C7'];

export function CostDonutChart({
  slices,
  centerLabel,
  centerValue,
}: CostDonutChartProps) {
  const { colors } = useTheme();
  const positiveSlices = slices.filter((s) => s.value > 0);
  const total = positiveSlices.reduce((sum, s) => sum + s.value, 0);

  const size = 160;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <View style={styles.container}>
      <View style={styles.chartWrap}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={colors.surfaceAlt}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {total > 0
              ? positiveSlices.map((slice, idx) => {
                  const pct = slice.value / total;
                  const dashLength = pct * circumference;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += dashLength;
                  return (
                    <Circle
                      key={slice.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke={SLICE_PALETTE[idx % SLICE_PALETTE.length]}
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${dashLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      fill="none"
                    />
                  );
                })
              : null}
          </G>
        </Svg>
        <View style={styles.centerOverlay}>
          <Text
            style={[
              styles.centerLabel,
              { color: colors.textMuted, fontFamily: typography.fonts.medium },
            ]}
          >
            {centerLabel}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.centerValue,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            {centerValue}
          </Text>
        </View>
      </View>

      <View style={styles.legend}>
        {positiveSlices.map((slice, idx) => (
          <View key={slice.label} style={styles.legendRow}>
            <View
              style={[
                styles.dot,
                { backgroundColor: SLICE_PALETTE[idx % SLICE_PALETTE.length] },
              ]}
            />
            <Text
              style={[
                styles.legendLabel,
                { color: colors.text, fontFamily: typography.fonts.regular },
              ]}
            >
              {slice.label}
            </Text>
            <Text
              style={[
                styles.legendValue,
                { color: colors.textMuted, fontFamily: typography.fonts.semibold },
              ]}
            >
              {slice.formattedValue}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[6],
  },
  chartWrap: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[3],
  },
  centerLabel: {
    fontSize: typography.sizes.xs,
  },
  centerValue: {
    fontSize: typography.sizes.md,
    fontVariant: ['tabular-nums'],
  },
  legend: {
    flex: 1,
    minWidth: 180,
    gap: spacing[2],
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: typography.sizes.sm,
  },
  legendValue: {
    fontSize: typography.sizes.sm,
    fontVariant: ['tabular-nums'],
  },
});
