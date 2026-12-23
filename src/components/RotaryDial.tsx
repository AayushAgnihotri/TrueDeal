import React, { useMemo } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Minus, Plus } from 'lucide-react-native';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface RotaryDialProps {
  label: string;
  value: number;
  onChangeValue: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  helpText?: string;
}

export function RotaryDial({
  label,
  value,
  onChangeValue,
  min,
  max,
  step = 1,
  suffix,
  helpText,
}: RotaryDialProps) {
  const { colors } = useTheme();
  const safeVal = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
  const ratio = max > min ? (safeVal - min) / (max - min) : 0;

  // Sweep from -135deg to +135deg
  const angleDeg = -135 + ratio * 270;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;

  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const r = 36;

  const needleX = cx + Math.cos(angleRad) * (r - 8);
  const needleY = cy + Math.sin(angleRad) * (r - 8);

  const clampAndStep = useMemo(
    () => (raw: number) => {
      const stepped = Math.round(raw / step) * step;
      const clamped = Math.min(max, Math.max(min, stepped));
      return Math.round(clamped * 100) / 100;
    },
    [min, max, step],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gesture) => {
          const deltaSteps = Math.round((gesture.dx - gesture.dy) / 14);
          if (deltaSteps !== 0) {
            onChangeValue(clampAndStep(safeVal + deltaSteps * step));
          }
        },
      }),
    [clampAndStep, onChangeValue, safeVal, step],
  );

  const ticks = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= 10; i += 1) {
      const tDeg = -135 + (i / 10) * 270;
      const tRad = ((tDeg - 90) * Math.PI) / 180;
      const x1 = cx + Math.cos(tRad) * (r + 3);
      const y1 = cy + Math.sin(tRad) * (r + 3);
      const x2 = cx + Math.cos(tRad) * (r + 7);
      const y2 = cy + Math.sin(tRad) * (r + 7);
      arr.push({ x1, y1, x2, y2, active: i / 10 <= ratio });
    }
    return arr;
  }, [cx, cy, r, ratio]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.infoCol}>
        <Text
          style={[
            styles.label,
            { color: colors.text, fontFamily: typography.fonts.semibold },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[
            styles.readout,
            { color: colors.primary, fontFamily: typography.fonts.bold },
          ]}
        >
          {safeVal}
          {suffix ? ` ${suffix}` : ''}
        </Text>
        {helpText ? (
          <Text
            style={[
              styles.help,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {helpText}
          </Text>
        ) : null}

        <View style={styles.stepRow}>
          <Pressable
            onPress={() => onChangeValue(clampAndStep(safeVal - step))}
            accessibilityRole="button"
            accessibilityLabel={`Decrease ${label}`}
            style={({ pressed }) => [
              styles.stepBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.metallicBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Minus size={15} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => onChangeValue(clampAndStep(safeVal + step))}
            accessibilityRole="button"
            accessibilityLabel={`Increase ${label}`}
            style={({ pressed }) => [
              styles.stepBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.metallicBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Plus size={15} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View
        {...panResponder.panHandlers}
        accessibilityLabel={`${label} rotary dial: ${safeVal}${suffix ? ` ${suffix}` : ''}`}
        style={styles.dialWrap}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {ticks.map((t, i) => (
            <Line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.active ? colors.accent : colors.metallicBorder}
              strokeWidth={2}
              strokeLinecap="round"
            />
          ))}
          <Circle
            cx={cx}
            cy={cy}
            r={r - 2}
            fill={colors.surfaceInstrument}
            stroke={colors.metallicBorder}
            strokeWidth={2}
          />
          <Circle cx={cx} cy={cy} r={4} fill={colors.metallic} />
          <Line
            x1={cx}
            y1={cy}
            x2={needleX}
            y2={needleY}
            stroke={colors.accent}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  readout: {
    fontSize: typography.sizes.xl,
    lineHeight: typography.lineHeights.xl,
    fontVariant: ['tabular-nums'],
  },
  help: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  stepBtn: {
    minWidth: layout.minTouchTarget,
    minHeight: 36,
    borderRadius: radius.input,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialWrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
