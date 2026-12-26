import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { calculateCostOfWaiting, formatMoney } from '@/src/engine';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { SegmentedControl } from './SegmentedControl';
import { SliderField } from './SliderField';

interface CostOfWaitingCardProps {
  upfrontCost: number;
  monthlySavingsIfActNow: number;
  currency: string;
  locale: string;
}

const PRICE_CHANGE_OPTIONS = [
  { label: '−10% drop', value: '-10' },
  { label: '0% flat', value: '0' },
  { label: '+5% hike', value: '5' },
];

export function CostOfWaitingCard({
  upfrontCost,
  monthlySavingsIfActNow,
  currency,
  locale,
}: CostOfWaitingCardProps) {
  const { colors } = useTheme();
  const [delayMonths, setDelayMonths] = useState(6);
  const [priceChangeStr, setPriceChangeStr] = useState('0');

  const res = calculateCostOfWaiting({
    upfrontCost,
    monthlySavingsIfActNow,
    delayMonths,
    expectedPriceChangePct: Number(priceChangeStr),
    annualReturnPct: 6,
  });

  const isCostly = res.netCostOfWaiting > 0;

  return (
    <Card variant="recessed" style={styles.card}>
      <Text
        style={[
          styles.tag,
          { color: colors.primary, fontFamily: typography.fonts.semibold },
        ]}
      >
        COST OF WAITING SIMULATOR
      </Text>

      <SliderField
        label="Delay decision by"
        value={delayMonths}
        onChangeValue={setDelayMonths}
        min={1}
        max={24}
        step={1}
        suffix="mo"
      />

      <View style={styles.segWrap}>
        <Text
          style={[
            styles.label,
            { color: colors.textMuted, fontFamily: typography.fonts.medium },
          ]}
        >
          Expected price change while waiting
        </Text>
        <SegmentedControl
          options={PRICE_CHANGE_OPTIONS}
          value={priceChangeStr}
          onChange={setPriceChangeStr}
          accessibilityLabel="Expected price change"
        />
      </View>

      <View
        style={[
          styles.verdictBox,
          {
            backgroundColor: colors.surface,
            borderColor: isCostly ? colors.warning : colors.success,
          },
        ]}
      >
        <Text
          style={[
            styles.verdictAmount,
            {
              color: isCostly ? colors.warning : colors.success,
              fontFamily: typography.fonts.bold,
            },
          ]}
        >
          {res.netCostOfWaiting >= 0 ? 'Net cost of waiting: ' : 'Net savings from waiting: '}
          {formatMoney(Math.abs(res.netCostOfWaiting), currency, locale)}
        </Text>
        <Text
          style={[
            styles.sub,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          Missed savings: {formatMoney(res.missedSavings, currency, locale)} ·
          Interest earned: {formatMoney(res.investmentEarnedWhileWaiting, currency, locale)}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  tag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  segWrap: {
    gap: spacing[1],
  },
  label: {
    fontSize: typography.sizes.xs,
  },
  verdictBox: {
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    gap: 4,
  },
  verdictAmount: {
    fontSize: typography.sizes.md,
    fontVariant: ['tabular-nums'],
  },
  sub: {
    fontSize: typography.sizes.xs,
  },
});
