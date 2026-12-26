import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Radar, ShieldAlert } from 'lucide-react-native';
import {
  Button,
  Card,
  NumberField,
  Pill,
  RotaryDial,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import {
  DiscoveryCategory,
  formatMoney,
  scanDecision,
  UpkeepIntensity,
} from '@/src/engine';
import { useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const CATEGORY_OPTIONS: { label: string; value: DiscoveryCategory }[] = [
  { label: 'Device', value: 'device' },
  { label: 'Appliance', value: 'appliance' },
  { label: 'Car', value: 'car' },
  { label: 'Sub', value: 'subscription' },
];

const UPKEEP_OPTIONS: { label: string; value: UpkeepIntensity }[] = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
];

export default function DiscoverScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { currency, locale } = useSettingsStore();
  const { replaceForm } = useInputsStore();

  const [category, setCategory] = useState<DiscoveryCategory>('device');
  const [price, setPrice] = useState(currency === 'INR' ? 65000 : 1000);
  const [years, setYears] = useState(3);
  const [upkeep, setUpkeep] = useState<UpkeepIntensity>('medium');

  const isDesktop = width >= layout.tabletBreakpoint;

  const scan = useMemo(
    () =>
      scanDecision({
        category,
        headlinePrice: price,
        years,
        upkeep,
        currency,
        locale,
      }),
    [category, price, years, upkeep, currency, locale],
  );

  const handleCategoryChange = (next: DiscoveryCategory) => {
    setCategory(next);
    if (next === 'device') {
      setPrice(currency === 'INR' ? 65000 : 1000);
      setYears(3);
    } else if (next === 'appliance') {
      setPrice(currency === 'INR' ? 35000 : 600);
      setYears(5);
    } else if (next === 'car') {
      setPrice(currency === 'INR' ? 1200000 : 25000);
      setYears(5);
    } else {
      setPrice(currency === 'INR' ? 499 : 15);
      setYears(2);
    }
  };

  const handleLaunchCalculator = () => {
    replaceForm(scan.recommendedTemplate, scan.prefillValues);
    router.push(`/truecost/${scan.recommendedTemplate}`);
  };

  return (
    <Screen>
      <View style={styles.headerWrap}>
        <Pill label="SMART PRODUCT DISCOVERY" tone="neutral" />
        <SectionHeader
          title="Decision Scanner"
          subtitle="Enter a headline price to surface hidden ownership risks before you buy."
        />
      </View>

      <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
        <Card style={styles.inputCol}>
          <Text
            style={[
              styles.fieldLabel,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Category
          </Text>
          <SegmentedControl
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={handleCategoryChange}
            accessibilityLabel="Select product category"
          />

          <NumberField
            label={
              category === 'subscription'
                ? 'Monthly price tag'
                : 'Headline sticker price'
            }
            value={price}
            onChangeValue={setPrice}
            prefix={currency}
            min={0}
            max={100000000}
          />

          <RotaryDial
            label="Expected ownership / commitment"
            value={years}
            onChangeValue={setYears}
            min={0.5}
            max={20}
            step={0.5}
            suffix="yrs"
          />

          <View style={styles.upkeepWrap}>
            <Text
              style={[
                styles.fieldLabel,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Expected upkeep / usage intensity
            </Text>
            <SegmentedControl
              options={UPKEEP_OPTIONS}
              value={upkeep}
              onChange={setUpkeep}
              accessibilityLabel="Upkeep intensity"
            />
          </View>
        </Card>

        <Card variant="instrument" style={styles.radarCol}>
          <View style={styles.radarHeader}>
            <Radar size={18} color={colors.accent} />
            <Text
              style={[
                styles.radarTag,
                { color: colors.accent, fontFamily: typography.fonts.semibold },
              ]}
            >
              HIDDEN COST RADAR
            </Text>
          </View>

          <View>
            <Text
              style={[
                styles.radarLabel,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              Estimated True Monthly Cost
            </Text>
            <Text
              style={[
                styles.radarFigure,
                {
                  color: colors.textOnInstrument,
                  fontFamily: typography.fonts.bold,
                },
              ]}
            >
              {formatMoney(scan.estimatedMonthlyCost, currency, locale)}
              <Text style={styles.radarUnit}> / mo</Text>
            </Text>
            <Text
              style={[
                styles.radarSub,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              {scan.verdict}
            </Text>
          </View>

          <View style={styles.risksList}>
            {scan.hiddenRisks.map((risk) => (
              <View
                key={risk}
                style={[
                  styles.riskItem,
                  { backgroundColor: '#1E2220', borderColor: '#2E3330' },
                ]}
              >
                <ShieldAlert size={15} color={colors.accent} />
                <Text
                  style={[
                    styles.riskText,
                    {
                      color: colors.textOnInstrument,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {risk}
                </Text>
              </View>
            ))}
          </View>

          <Button
            label="Open Pre-Filled Calculator"
            fullWidth
            onPress={handleLaunchCalculator}
            icon={<ArrowRight size={16} color={colors.onPrimary} />}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  grid: {
    gap: spacing[4],
  },
  gridDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  inputCol: {
    flex: 1,
    gap: spacing[4],
  },
  fieldLabel: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  upkeepWrap: {
    gap: spacing[2],
  },
  radarCol: {
    flex: 1.05,
    gap: spacing[4],
  },
  radarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  radarTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  radarLabel: {
    fontSize: typography.sizes.xs,
  },
  radarFigure: {
    fontSize: typography.sizes.hero,
    lineHeight: typography.lineHeights.hero,
    fontVariant: ['tabular-nums'],
  },
  radarUnit: {
    fontSize: typography.sizes.md,
    opacity: 0.75,
  },
  radarSub: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
    marginTop: spacing[1],
  },
  risksList: {
    gap: spacing[2],
  },
  riskItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
  },
  riskText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
