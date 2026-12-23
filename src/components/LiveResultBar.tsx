import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Button } from './Button';
import { WinnerBadge } from './Pill';

interface LiveResultBarProps {
  primaryLabel: string;
  primaryValue: string;
  secondaryText?: string;
  winnerLabel?: string;
  ctaLabel: string;
  onPressCta: () => void;
}

export function LiveResultBar({
  primaryLabel,
  primaryValue,
  secondaryText,
  winnerLabel,
  ctaLabel,
  onPressCta,
}: LiveResultBarProps) {
  const { colors } = useTheme();
  const [announcedValue, setAnnouncedValue] = useState(primaryValue);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnouncedValue(primaryValue);
    }, 300);
    return () => clearTimeout(timer);
  }, [primaryValue]);

  return (
    <View style={styles.container}>
      <View
        style={styles.summaryCol}
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${primaryLabel}: ${announcedValue}`}
      >
        <View style={styles.topLine}>
          <Text
            style={[
              styles.label,
              { color: colors.textMuted, fontFamily: typography.fonts.medium },
            ]}
          >
            {primaryLabel}
          </Text>
          {winnerLabel ? <WinnerBadge label={winnerLabel} /> : null}
        </View>
        <Text
          style={[
            styles.value,
            { color: colors.text, fontFamily: typography.fonts.bold },
          ]}
        >
          {primaryValue}
        </Text>
        {secondaryText ? (
          <Text
            numberOfLines={1}
            style={[
              styles.secondary,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {secondaryText}
          </Text>
        ) : null}
      </View>

      <Button
        label={ctaLabel}
        onPress={onPressCta}
        icon={<ArrowRight size={16} color={colors.onPrimary} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  summaryCol: {
    flex: 1,
    gap: 2,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  label: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  value: {
    fontSize: typography.sizes.xl,
    lineHeight: typography.lineHeights.xl,
    fontVariant: ['tabular-nums'],
  },
  secondary: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
