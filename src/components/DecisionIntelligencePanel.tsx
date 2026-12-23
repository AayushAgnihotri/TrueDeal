import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TrendingUp } from 'lucide-react-native';
import {
  calculateOpportunityCost,
  CostDriverInsight,
  formatMoney,
} from '@/src/engine';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { MechanicalToggle } from './MechanicalToggle';
import { SegmentedControl } from './SegmentedControl';

interface DecisionIntelligencePanelProps {
  topDriver: CostDriverInsight | null;
  secondaryInsights: string[];
  opportunityPrincipal: number;
  opportunityYears: number;
  opportunityLabel: string;
  currency: string;
  locale: string;
}

const RATE_OPTIONS = [
  { label: '5%', value: '5' },
  { label: '7%', value: '7' },
  { label: '10%', value: '10' },
];

export function DecisionIntelligencePanel({
  topDriver,
  secondaryInsights,
  opportunityPrincipal,
  opportunityYears,
  opportunityLabel,
  currency,
  locale,
}: DecisionIntelligencePanelProps) {
  const { colors } = useTheme();
  const [showOpportunity, setShowOpportunity] = useState(false);
  const [rateStr, setRateStr] = useState('7');

  const opp = calculateOpportunityCost(
    opportunityPrincipal,
    opportunityYears,
    Number(rateStr),
  );

  return (
    <Card variant="recessed" style={styles.card}>
      <View style={styles.headerRow}>
        <TrendingUp size={16} color={colors.primary} />
        <Text
          style={[
            styles.tag,
            { color: colors.primary, fontFamily: typography.fonts.semibold },
          ]}
        >
          DECISION INTELLIGENCE
        </Text>
      </View>

      {topDriver ? (
        <View style={styles.block}>
          <Text
            style={[
              styles.blockTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Primary Cost Driver
          </Text>
          <Text
            style={[
              styles.blockText,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {topDriver.summary}
          </Text>
          <View
            style={[
              styles.barTrack,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.barFill,
                {
                  width: `${Math.min(100, Math.max(4, topDriver.topSharePct))}%`,
                  backgroundColor: colors.primary,
                },
              ]}
            />
          </View>
        </View>
      ) : null}

      {secondaryInsights.map((line, idx) => (
        <View key={`${idx}-${line}`} style={styles.block}>
          <Text
            style={[
              styles.blockText,
              { color: colors.text, fontFamily: typography.fonts.medium },
            ]}
          >
            {line}
          </Text>
        </View>
      ))}

      {opportunityPrincipal > 0 && opportunityYears > 0 ? (
        <View style={styles.oppWrap}>
          <MechanicalToggle
            label="Show Opportunity Cost"
            value={showOpportunity}
            onChange={setShowOpportunity}
          />

          {showOpportunity ? (
            <View
              style={[
                styles.oppBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.blockText,
                  {
                    color: colors.textMuted,
                    fontFamily: typography.fonts.regular,
                  },
                ]}
              >
                {opportunityLabel} invested at {rateStr}%/yr for{' '}
                {opportunityYears} yrs:
              </Text>
              <Text
                style={[
                  styles.oppValue,
                  { color: colors.primary, fontFamily: typography.fonts.bold },
                ]}
              >
                {formatMoney(opp.futureValue, currency, locale)}{' '}
                <Text
                  style={[
                    styles.oppGain,
                    {
                      color: colors.accent,
                      fontFamily: typography.fonts.semibold,
                    },
                  ]}
                >
                  (+{formatMoney(opp.investmentGain, currency, locale)} gain)
                </Text>
              </Text>
              <SegmentedControl
                options={RATE_OPTIONS}
                value={rateStr}
                onChange={setRateStr}
                accessibilityLabel="Annual return rate"
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  tag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  block: {
    gap: spacing[1],
  },
  blockTitle: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  blockText: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  barTrack: {
    height: 8,
    borderRadius: radius.sharp,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 2,
  },
  barFill: {
    height: 8,
  },
  oppWrap: {
    gap: spacing[2],
  },
  oppBox: {
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    gap: spacing[2],
  },
  oppValue: {
    fontSize: typography.sizes.lg,
    fontVariant: ['tabular-nums'],
  },
  oppGain: {
    fontSize: typography.sizes.sm,
  },
});
