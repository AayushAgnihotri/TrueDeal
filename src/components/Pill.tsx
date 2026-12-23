import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export type PillTone = 'neutral' | 'primary' | 'accent' | 'success' | 'danger';

interface PillProps {
  label: string;
  tone?: PillTone;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Pill({ label, tone = 'neutral', icon, style }: PillProps) {
  const { colors } = useTheme();

  const toneColors = {
    neutral: { bg: colors.surfaceAlt, text: colors.textMuted, border: colors.border },
    primary: { bg: colors.primarySoft, text: colors.primary, border: colors.primarySoft },
    accent: { bg: colors.accent, text: colors.onAccent, border: colors.accent },
    success: { bg: colors.surfaceAlt, text: colors.success, border: colors.success },
    danger: { bg: colors.surfaceAlt, text: colors.danger, border: colors.danger },
  }[tone];

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: toneColors.bg,
          borderColor: toneColors.border,
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.text,
          {
            color: toneColors.text,
            fontFamily: typography.fonts.semibold,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function WinnerBadge({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <Pill
      label={label}
      tone="accent"
      icon={<Trophy size={13} color={colors.onAccent} />}
    />
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  text: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
