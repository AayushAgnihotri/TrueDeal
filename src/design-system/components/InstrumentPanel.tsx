import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { dsRadius, dsSpacing } from '../tokens/layout';

interface InstrumentPanelProps {
  children: React.ReactNode;
  tone?: 'instrument' | 'editorial' | 'elevated';
  accentBar?: 'emerald' | 'amber' | 'coral' | 'none';
  style?: StyleProp<ViewStyle>;
}

/**
 * Signature TrueDeal panel surface with calibrated hairline border and optional top rule.
 */
export function InstrumentPanel({
  children,
  tone = 'editorial',
  accentBar = 'none',
  style,
}: InstrumentPanelProps) {
  const { colors } = useTheme();

  const backgroundColor =
    tone === 'instrument'
      ? colors.surfaceInstrument
      : tone === 'elevated'
        ? colors.surfaceAlt
        : colors.surface;

  const borderColor =
    tone === 'instrument' ? '#26302C' : colors.border;

  const barColor =
    accentBar === 'emerald'
      ? colors.primary
      : accentBar === 'amber'
        ? colors.accent
        : accentBar === 'coral'
          ? colors.danger
          : 'transparent';

  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor,
          borderColor,
        },
        style,
      ]}
    >
      {accentBar !== 'none' ? (
        <View style={[styles.topRule, { backgroundColor: barColor }]} />
      ) : null}
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: dsRadius.panel,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topRule: {
    height: 3,
    width: '100%',
  },
  inner: {
    padding: dsSpacing[5],
    gap: dsSpacing[3],
  },
});
