import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { NumberField, NumberFieldProps } from './NumberField';

interface SliderFieldProps extends NumberFieldProps {
  min: number;
  max: number;
  step?: number;
}

export function SliderField({
  min,
  max,
  step = 1,
  value,
  onChangeValue,
  label,
  ...rest
}: SliderFieldProps) {
  const { colors } = useTheme();
  const clamped = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
  const mid = Math.round(((min + max) / 2) * 10) / 10;

  return (
    <View style={styles.container}>
      <NumberField
        label={label}
        value={value}
        onChangeValue={onChangeValue}
        min={min}
        max={max}
        {...rest}
      />
      <Slider
        minimumValue={min}
        maximumValue={max}
        step={step}
        value={clamped}
        onValueChange={onChangeValue}
        minimumTrackTintColor={colors.primary}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.accent}
        accessibilityLabel={`${label} slider`}
        style={styles.slider}
      />
      <View style={styles.tickRow}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
          <View
            key={idx}
            style={[
              styles.tick,
              {
                height: idx % 4 === 0 ? 7 : 4,
                backgroundColor: colors.metallicBorder,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.scaleLabels}>
        <Text
          style={[
            styles.scaleText,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {min}
        </Text>
        <Text
          style={[
            styles.scaleText,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {mid}
        </Text>
        <Text
          style={[
            styles.scaleText,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {max}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing[1],
  },
  slider: {
    width: '100%',
    height: 36,
  },
  tickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 6,
    marginTop: -6,
  },
  tick: {
    width: 1,
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  scaleText: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
});
