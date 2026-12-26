import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Link2, Radar, Scale, ShieldAlert } from 'lucide-react-native';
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
  ParsedProductUrl,
  parseProductUrl,
  scanDecision,
  UpkeepIntensity,
} from '@/src/engine';
import { NumericMap, useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { getTemplateDefaults, TEMPLATES } from '@/src/templates';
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
  const { replaceForm, initCompareForm, setCompareField, setCompareOptionName } =
    useInputsStore();

  const [category, setCategory] = useState<DiscoveryCategory>('device');
  const [price, setPrice] = useState(currency === 'INR' ? 65000 : 1000);
  const [years, setYears] = useState(3);
  const [upkeep, setUpkeep] = useState<UpkeepIntensity>('medium');
  const [urlInput, setUrlInput] = useState('');
  const [parsedUrl, setParsedUrl] = useState<ParsedProductUrl | null>(null);
  const [pinnedA, setPinnedA] = useState<{
    title: string;
    values: NumericMap;
  } | null>(null);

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

  const handleParseUrl = () => {
    const parsed = parseProductUrl(urlInput);
    setParsedUrl(parsed);
    if (parsed.valid) {
      if (parsed.suggestedCategory) {
        setCategory(parsed.suggestedCategory);
      }
      if (parsed.extractedPrice !== null) {
        setPrice(parsed.extractedPrice);
      }
    }
  };

  const handlePinAsOptionA = () => {
    setPinnedA({
      title: parsedUrl?.valid ? parsedUrl.extractedTitle : 'Scanned Option A',
      values: { ...scan.prefillValues },
    });
  };

  const handleComparePinned = () => {
    if (!pinnedA) return;
    const tpl = TEMPLATES['compare-product'];
    const defA = getTemplateDefaults(tpl, currency, 'a');
    const defB = getTemplateDefaults(tpl, currency, 'b');
    initCompareForm(
      'compare-product',
      { ...defA, ...pinnedA.values },
      { ...defB, ...scan.prefillValues },
      pinnedA.title,
      parsedUrl?.valid ? parsedUrl.extractedTitle : 'Scanned Option B',
    );
    Object.entries(pinnedA.values).forEach(([k, v]) => {
      setCompareField('compare-product', 'a', k, v);
    });
    Object.entries(scan.prefillValues).forEach(([k, v]) => {
      setCompareField('compare-product', 'b', k, v);
    });
    setCompareOptionName('compare-product', 'a', pinnedA.title);
    setCompareOptionName(
      'compare-product',
      'b',
      parsedUrl?.valid ? parsedUrl.extractedTitle : 'Scanned Option B',
    );
    router.push('/betterdeal/product');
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
          <View style={styles.urlBox}>
            <View style={styles.urlHeader}>
              <Link2 size={15} color={colors.primary} />
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.text, fontFamily: typography.fonts.semibold },
                ]}
              >
                Paste Product URL (Optional)
              </Text>
            </View>
            <View style={styles.urlRow}>
              <TextInput
                value={urlInput}
                onChangeText={setUrlInput}
                placeholder="https://www.amazon.in/dp/..."
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.urlInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                    fontFamily: typography.fonts.regular,
                  },
                ]}
              />
              <Button
                label="Scan URL"
                variant="secondary"
                onPress={handleParseUrl}
              />
            </View>
            {parsedUrl ? (
              <View
                style={[
                  styles.verifyBanner,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: parsedUrl.valid ? colors.border : colors.danger,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.verifyText,
                    {
                      color: parsedUrl.valid ? colors.text : colors.danger,
                      fontFamily: typography.fonts.medium,
                    },
                  ]}
                >
                  {parsedUrl.valid
                    ? `${parsedUrl.marketplace}: ${parsedUrl.extractedTitle} · Verify: ${parsedUrl.requiresUserVerification.join(', ')}`
                    : parsedUrl.error}
                </Text>
              </View>
            ) : null}
          </View>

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

          <View style={styles.compareActions}>
            <Button
              label={pinnedA ? `Pinned A: ${pinnedA.title.slice(0, 18)}` : 'Pin as Option A'}
              variant="secondary"
              onPress={handlePinAsOptionA}
            />
            {pinnedA ? (
              <Button
                label="Compare A vs Current"
                variant="primary"
                onPress={handleComparePinned}
                icon={<Scale size={14} color={colors.onPrimary} />}
              />
            ) : null}
          </View>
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
  urlBox: {
    gap: spacing[2],
  },
  urlHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  urlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  urlInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.sizes.sm,
  },
  verifyBanner: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[2],
  },
  verifyText: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  compareActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
