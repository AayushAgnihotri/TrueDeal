import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface CompareBarChartProps {
  labelA: string;
  valueA: number;
  formattedA: string;
  labelB: string;
  valueB: number;
  formattedB: string;
  winner?: 'a' | 'b' | 'tie';
}

export function CompareBarChart({
  labelA,
  valueA,
  formattedA,
  labelB,
  valueB,
  formattedB,
  winner = 'tie',
}: CompareBarChartProps) {
  const { colors } = useTheme();
  const maxVal = Math.max(Math.abs(valueA), Math.abs(valueB), 1);

  const pctA = Math.max(4, Math.round((Math.abs(valueA) / maxVal) * 100));
  const pctB = Math.max(4, Math.round((Math.abs(valueB) / maxVal) * 100));

  const colorA = winner === 'a' ? colors.accent : colors.primary;
  const colorB = winner === 'b' ? colors.accent : colors.textMuted;

  return (
    <View style={styles.container}>
      <View style={styles.barBlock}>
        <View style={styles.rowHeader}>
          <Text
            style={[
              styles.label,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {labelA}
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            {formattedA}
          </Text>
        </View>
        <Svg width="100%" height={20}>
          <Rect
            x={0}
            y={0}
            width="100%"
            height={20}
            rx={6}
            fill={colors.surfaceAlt}
          />
          <Rect
            x={0}
            y={0}
            width={`${pctA}%`}
            height={20}
            rx={6}
            fill={colorA}
          />
        </Svg>
      </View>

      <View style={styles.barBlock}>
        <View style={styles.rowHeader}>
          <Text
            style={[
              styles.label,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {labelB}
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            {formattedB}
          </Text>
        </View>
        <Svg width="100%" height={20}>
          <Rect
            x={0}
            y={0}
            width="100%"
            height={20}
            rx={6}
            fill={colors.surfaceAlt}
          />
          <Rect
            x={0}
            y={0}
            width={`${pctB}%`}
            height={20}
            rx={6}
            fill={colorB}
          />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing[3],
  },
  barBlock: {
    gap: spacing[1],
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: typography.sizes.sm,
  },
  value: {
    fontSize: typography.sizes.sm,
    fontVariant: ['tabular-nums'],
  },
});
