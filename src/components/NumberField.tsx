import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Tooltip } from './Tooltip';

export interface NumberFieldProps {
  label: string;
  value: number;
  onChangeValue: (next: number) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  error?: string;
  warning?: string;
  helpText?: string;
  placeholder?: string;
  accessibilityLabel?: string;
}

export function NumberField({
  label,
  value,
  onChangeValue,
  prefix,
  suffix,
  min,
  max,
  error,
  warning,
  helpText,
  placeholder,
  accessibilityLabel,
}: NumberFieldProps) {
  const { colors } = useTheme();
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  const displayedText = focused
    ? text
    : Number.isFinite(value)
      ? String(value)
      : '0';

  const handleFocus = () => {
    setText(Number.isFinite(value) ? String(value) : '0');
    setFocused(true);
  };

  const handleChangeText = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.-]/g, '');
    setText(cleaned);

    if (cleaned === '' || cleaned === '-' || cleaned === '.') {
      return;
    }

    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) {
      return;
    }

    let clamped = parsed;
    if (min !== undefined && clamped < min) {
      clamped = min;
    }
    if (max !== undefined && clamped > max) {
      clamped = max;
    }
    onChangeValue(clamped);
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = Number(text);
    if (!Number.isFinite(parsed) || text.trim() === '') {
      const fallback = min ?? 0;
      setText(String(fallback));
      onChangeValue(fallback);
      return;
    }
    let clamped = parsed;
    if (min !== undefined && clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    setText(String(clamped));
    onChangeValue(clamped);
  };

  const borderColor = error
    ? colors.danger
    : warning
      ? colors.warning
      : focused
        ? colors.primary
        : colors.border;

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text
          style={[
            styles.label,
            { color: colors.text, fontFamily: typography.fonts.medium },
          ]}
        >
          {label}
        </Text>
        {helpText ? <Tooltip title={label} text={helpText} /> : null}
      </View>

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: colors.surface,
            borderColor,
          },
        ]}
      >
        {prefix ? (
          <Text
            style={[
              styles.affix,
              { color: colors.textMuted, fontFamily: typography.fonts.medium },
            ]}
          >
            {prefix}
          </Text>
        ) : null}

        <TextInput
          value={displayedText}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          keyboardType="decimal-pad"
          placeholder={placeholder ?? '0'}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={accessibilityLabel ?? label}
          style={[
            styles.input,
            {
              color: colors.text,
              fontFamily: typography.fonts.semibold,
            },
          ]}
        />

        {suffix ? (
          <Text
            style={[
              styles.affix,
              { color: colors.textMuted, fontFamily: typography.fonts.medium },
            ]}
          >
            {suffix}
          </Text>
        ) : null}
      </View>

      {error ? (
        <Text
          style={[
            styles.message,
            { color: colors.danger, fontFamily: typography.fonts.regular },
          ]}
        >
          {error}
        </Text>
      ) : warning ? (
        <Text
          style={[
            styles.message,
            { color: colors.warning, fontFamily: typography.fonts.regular },
          ]}
        >
          {warning}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing[1],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  label: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  inputBox: {
    minHeight: layout.minTouchTarget,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  affix: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    fontSize: typography.sizes.md,
    paddingVertical: spacing[2],
    fontVariant: ['tabular-nums'],
  },
  message: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
