import React from 'react';
import { StyleSheet, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { spacing } from '@/src/theme/tokens';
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
        thumbTintColor={colors.primary}
        accessibilityLabel={`${label} slider`}
        style={styles.slider}
      />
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
});
