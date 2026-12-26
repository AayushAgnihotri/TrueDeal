import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { dsRadius, dsSpacing } from '../tokens/layout';
import { dsTypography } from '../typography/scale';

interface MetricTileProps {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'emerald' | 'amber' | 'coral' | 'instrument';
  style?: StyleProp<ViewStyle>;
}

export function MetricTile({
  label,
  value,
  hint,
  tone = 'default',
  style,
}: MetricTileProps) {
  const { colors } = useTheme();
  const isInstrument = tone === 'instrument';

  const valueColor =
    tone === 'emerald'
      ? colors.success
      : tone === 'amber'
        ? colors.accent
        : tone === 'coral'
          ? colors.danger
          : isInstrument
            ? colors.textOnInstrument
            : colors.text;

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: isInstrument
            ? '#1A211E'
            : colors.surfaceAlt,
          borderColor: isInstrument ? '#2A3530' : colors.border,
        },
        style,
      ]}
    >
      <Text
        style={[
          dsTypography.eyebrow,
          { color: isInstrument ? colors.textMutedOnInstrument : colors.textMuted },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        style={[dsTypography.metricMedium, { color: valueColor }]}
        numberOfLines={1}
      >
        {value}
      </Text>
      {hint ? (
        <Text
          style={[
            dsTypography.caption,
            { color: isInstrument ? colors.textMutedOnInstrument : colors.textMuted },
          ]}
          numberOfLines={2}
        >
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: dsRadius.card,
    borderWidth: 1,
    padding: dsSpacing[4],
    gap: dsSpacing[1],
    minWidth: 140,
    flex: 1,
  },
});
