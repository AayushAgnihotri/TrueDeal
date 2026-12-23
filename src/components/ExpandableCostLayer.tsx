import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface ExpandableCostLayerProps {
  title: string;
  countLabel?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function ExpandableCostLayer({
  title,
  countLabel,
  defaultOpen = false,
  children,
}: ExpandableCostLayerProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: open ? colors.primary : colors.metallicBorder,
        },
      ]}
    >
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}
      >
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.title,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {title}
          </Text>
          {countLabel ? (
            <Text
              style={[
                styles.count,
                { color: colors.textMuted, fontFamily: typography.fonts.medium },
              ]}
            >
              {countLabel}
            </Text>
          ) : null}
        </View>
        {open ? (
          <ChevronUp size={18} color={colors.textMuted} />
        ) : (
          <ChevronDown size={18} color={colors.textMuted} />
        )}
      </Pressable>

      {open ? (
        <View style={[styles.body, { borderTopColor: colors.border }]}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  header: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  count: {
    fontSize: typography.sizes.xs,
  },
  body: {
    borderTopWidth: 1,
    padding: spacing[4],
    gap: spacing[3],
  },
});
