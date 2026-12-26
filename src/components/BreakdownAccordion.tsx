import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { BreakdownItem, formatMoney } from '@/src/engine';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';

interface BreakdownAccordionProps {
  title?: string;
  items: BreakdownItem[];
  currency: string;
  locale: string;
  defaultOpen?: boolean;
}

export function BreakdownAccordion({
  title = 'Formula Breakdown',
  items,
  currency,
  locale,
  defaultOpen = true,
}: BreakdownAccordionProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Card style={styles.card}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}
      >
        <Text
          style={[
            styles.title,
            { color: colors.text, fontFamily: typography.fonts.semibold },
          ]}
        >
          {title}
        </Text>
        {open ? (
          <ChevronUp size={18} color={colors.textMuted} />
        ) : (
          <ChevronDown size={18} color={colors.textMuted} />
        )}
      </Pressable>

      {open ? (
        <View style={[styles.list, { borderTopColor: colors.border }]}>
          {items.map((item, idx) => (
            <View key={`${idx}-${item.label}`} style={styles.row}>
              <Text
                style={[
                  styles.itemLabel,
                  { color: colors.textMuted, fontFamily: typography.fonts.regular },
                ]}
              >
                {item.label}
              </Text>
              <Text
                style={[
                  styles.itemAmount,
                  {
                    color: item.isDeduction ? colors.success : colors.text,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              >
                {item.isDeduction ? '− ' : ''}
                {item.unit === 'hours'
                  ? `${item.amount.toFixed(1)} hrs/mo`
                  : formatMoney(item.amount, currency, locale)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  title: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  list: {
    borderTopWidth: 1,
    paddingTop: spacing[3],
    gap: spacing[2],
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[3],
  },
  itemLabel: {
    flex: 1,
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  itemAmount: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
    fontVariant: ['tabular-nums'],
  },
});
