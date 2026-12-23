import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface MechanicalToggleProps {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
  onLabel?: string;
  offLabel?: string;
}

export function MechanicalToggle({
  label,
  value,
  onChange,
  onLabel = 'ON',
  offLabel = 'OFF',
}: MechanicalToggleProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={[
        styles.row,
        {
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: colors.text, fontFamily: typography.fonts.medium },
        ]}
      >
        {label}
      </Text>

      <View
        style={[
          styles.housing,
          {
            backgroundColor: colors.surfaceInstrument,
            borderColor: colors.metallicBorder,
          },
        ]}
      >
        <View
          style={[
            styles.rocker,
            {
              backgroundColor: value ? colors.primary : colors.metallic,
              alignSelf: value ? 'flex-end' : 'flex-start',
            },
          ]}
        >
          <Text
            style={[
              styles.rockerText,
              {
                color: value ? colors.onPrimary : '#141615',
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {value ? onLabel : offLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.minTouchTarget,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  label: {
    flex: 1,
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  housing: {
    width: 72,
    height: 30,
    borderRadius: radius.sharp,
    borderWidth: 1,
    padding: 2,
    justifyContent: 'center',
  },
  rocker: {
    width: 36,
    height: 24,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rockerText: {
    fontSize: 10,
    letterSpacing: 0.6,
  },
});
