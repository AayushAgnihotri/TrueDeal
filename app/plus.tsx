import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Sparkles } from 'lucide-react-native';
import {
  Button,
  Card,
  MechanicalToggle,
  Pill,
  Screen,
  SectionHeader,
} from '@/src/components';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const FREE_FEATURES = [
  'All 8 TrueCost & BetterDeal calculators',
  'Interactive Decision Balance & Break-Even Timeline',
  'Decision Scanner & Hidden Cost Radar',
  'Unlimited local history + JSON backup',
  'PNG ShareCard & text summary export',
];

const PLUS_FEATURES = [
  'CSV / Spreadsheet report export of all decisions',
  'Optional AI plain-language explanations (v1.1 Worker)',
  'Cloud history sync & public share links (v2)',
  'Branded creator & educator share cards',
];

export default function PlusScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { plan, setPlan, currency } = useSettingsStore();

  const isWide = width >= layout.tabletBreakpoint;
  const plusPrice = currency === 'INR' ? '₹299 one-time' : '$4.99 one-time';

  return (
    <Screen>
      <View style={styles.header}>
        <Pill label="TRUEDEAL PLUS" tone="accent" />
        <SectionHeader
          title="Keep core tools free. Unlock power workflows."
          subtitle="TrueDeal’s calculators stay 100% free with no ads. TrueDeal Plus adds export, creator, and optional AI tools."
        />
      </View>

      <Card style={styles.previewCard}>
        <MechanicalToggle
          label="Preview TrueDeal Plus features locally"
          value={plan === 'plus'}
          onChange={(enabled) => setPlan(enabled ? 'plus' : 'free')}
          onLabel="PLUS"
          offLabel="FREE"
        />
      </Card>

      <View style={[styles.grid, isWide && styles.gridWide]}>
        <Card style={styles.tierCard}>
          <Text
            style={[
              styles.tierTag,
              { color: colors.textMuted, fontFamily: typography.fonts.semibold },
            ]}
          >
            FREE FOREVER
          </Text>
          <Text
            style={[
              styles.tierPrice,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            $0
          </Text>
          <View style={styles.featureList}>
            {FREE_FEATURES.map((feat) => (
              <View key={feat} style={styles.featureRow}>
                <Check size={16} color={colors.primary} />
                <Text
                  style={[
                    styles.featureText,
                    { color: colors.text, fontFamily: typography.fonts.regular },
                  ]}
                >
                  {feat}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <Card variant="instrument" style={styles.tierCard}>
          <View style={styles.plusTop}>
            <Text
              style={[
                styles.tierTag,
                { color: colors.accent, fontFamily: typography.fonts.semibold },
              ]}
            >
              TRUEDEAL PLUS
            </Text>
            <Sparkles size={16} color={colors.accent} />
          </View>
          <Text
            style={[
              styles.tierPrice,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {plusPrice}
          </Text>
          <View style={styles.featureList}>
            {PLUS_FEATURES.map((feat) => (
              <View key={feat} style={styles.featureRow}>
                <Check size={16} color={colors.accent} />
                <Text
                  style={[
                    styles.featureText,
                    {
                      color: colors.textOnInstrument,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {feat}
                </Text>
              </View>
            ))}
          </View>

          <Button
            label={
              plan === 'plus'
                ? 'Plus Preview Active · Go to History'
                : 'Enable Plus Preview'
            }
            fullWidth
            onPress={() => {
              if (plan === 'plus') {
                router.push('/history');
              } else {
                setPlan('plus');
              }
            }}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  previewCard: {
    marginBottom: spacing[4],
  },
  grid: {
    gap: spacing[4],
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  tierCard: {
    flex: 1,
    gap: spacing[3],
  },
  plusTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tierTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  tierPrice: {
    fontSize: typography.sizes['2xl'],
    lineHeight: typography.lineHeights['2xl'],
  },
  featureList: {
    gap: spacing[2],
    flex: 1,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
  },
  featureText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
});
