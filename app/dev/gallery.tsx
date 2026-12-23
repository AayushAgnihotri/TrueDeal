import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import {
  BreakEvenTimeline,
  Button,
  Card,
  DecisionBalance,
  EmptyState,
  ExpandableCostLayer,
  MechanicalToggle,
  NumberField,
  Pill,
  RotaryDial,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
  WinnerBadge,
} from '@/src/components';
import {
  buildCumulativeCostSeries,
  compareJobs,
  formatMoney,
} from '@/src/engine';
import { en } from '@/src/i18n/en';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function DevGalleryScreen() {
  const { colors, resolvedTheme, setMode } = useTheme();
  const router = useRouter();
  const [price, setPrice] = useState(65000);
  const [years, setYears] = useState(3);
  const [segment, setSegment] = useState<'a' | 'b'>('a');
  const [includeTax, setIncludeTax] = useState(true);
  const [timeValue, setTimeValue] = useState(50);

  const jobPreview = useMemo(
    () =>
      compareJobs(
        {
          monthlySalary: 90000,
          monthlyBenefitsValue: 0,
          commuteCostPerMonth: 6000,
          workHoursPerDay: 9,
          commuteHoursPerDay: 2,
          workDaysPerMonth: 22,
          otherMonthlyCosts: 0,
        },
        {
          monthlySalary: 80000,
          monthlyBenefitsValue: 0,
          commuteCostPerMonth: 2000,
          workHoursPerDay: 8,
          commuteHoursPerDay: 0.5,
          workDaysPerMonth: 22,
          otherMonthlyCosts: 0,
        },
        timeValue,
      ),
    [timeValue],
  );

  const seriesA = useMemo(
    () => buildCumulativeCostSeries(1000, 50, 36, 200),
    [],
  );
  const seriesB = useMemo(
    () => buildCumulativeCostSeries(1600, 20, 36, 400),
    [],
  );

  if (!__DEV__) {
    return (
      <Screen>
        <EmptyState
          icon={<Sparkles size={22} color={colors.textMuted} />}
          title={en.notFound.title}
          body={en.notFound.body}
          actionLabel={en.notFound.goHome}
          onAction={() => router.replace('/')}
        />
      </Screen>
    );
  }

  const swatches = [
    { name: 'Paper / Bg', hex: colors.bg },
    { name: 'Stone Alt', hex: colors.surfaceAlt },
    { name: 'Instrument', hex: colors.surfaceInstrument },
    { name: 'Forest / Petrol', hex: colors.primary },
    { name: 'Metallic', hex: colors.metallic },
    { name: 'Amber Accent', hex: colors.accent },
  ];

  return (
    <Screen>
      <SectionHeader
        title="TrueDeal Design System · Phase 1"
        subtitle="Editorial + Industrial Physical Objects"
        action={
          <SegmentedControl
            options={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
            ]}
            value={resolvedTheme}
            onChange={(m) => setMode(m)}
            accessibilityLabel="Preview theme"
          />
        }
      />

      <View style={styles.stack}>
        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Material Palette
          </Text>
          <View style={styles.swatchGrid}>
            {swatches.map((s) => (
              <View key={s.name} style={styles.swatchItem}>
                <View
                  style={[
                    styles.swatchBox,
                    { backgroundColor: s.hex, borderColor: colors.border },
                  ]}
                />
                <Text
                  style={[
                    styles.swatchLabel,
                    { color: colors.text, fontFamily: typography.fonts.medium },
                  ]}
                >
                  {s.name}
                </Text>
                <Text
                  style={[
                    styles.swatchHex,
                    {
                      color: colors.textMuted,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {s.hex}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Editorial Typography
          </Text>
          <Text
            style={{
              color: colors.text,
              fontFamily: typography.fonts.bold,
              fontSize: typography.sizes.display,
              lineHeight: typography.lineHeights.display,
              letterSpacing: typography.tracking.tight,
            }}
          >
            Think beyond.
          </Text>
          <Text
            style={{
              color: colors.primary,
              fontFamily: typography.fonts.bold,
              fontSize: typography.sizes.hero,
              lineHeight: typography.lineHeights.hero,
              fontVariant: ['tabular-nums'],
            }}
          >
            $1,583.33 / mo
          </Text>
        </Card>

        <View style={styles.variantRow}>
          <Card variant="default" style={styles.variantCard}>
            <Text
              style={[
                styles.groupTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Default Paper Surface
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: typography.sizes.sm }}>
              Crisp 8px corner, hairline border, realistic contact shadow.
            </Text>
          </Card>

          <Card variant="recessed" style={styles.variantCard}>
            <Text
              style={[
                styles.groupTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Recessed Stone Surface
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: typography.sizes.sm }}>
              Warm stone tone for secondary panels and track wells.
            </Text>
          </Card>

          <Card variant="instrument" style={styles.variantCard}>
            <Text
              style={[
                styles.groupTitle,
                {
                  color: colors.textOnInstrument,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            >
              Charcoal Instrument
            </Text>
            <Text
              style={{
                color: colors.textMutedOnInstrument,
                fontSize: typography.sizes.sm,
              }}
            >
              High-contrast dark hardware block for calculators & results.
            </Text>
          </Card>
        </View>

        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Controls, Pills & Badges
          </Text>
          <View style={styles.rowWrap}>
            <Button label="Primary" onPress={() => {}} variant="primary" />
            <Button label="Secondary" onPress={() => {}} variant="secondary" />
            <Button label="Ghost" onPress={() => {}} variant="ghost" />
            <Button label="Danger" onPress={() => {}} variant="danger" />
          </View>
          <View style={styles.rowWrap}>
            <Pill label="Neutral" tone="neutral" />
            <Pill label="Primary" tone="primary" />
            <Pill label="Success" tone="success" />
            <WinnerBadge label="Option B Wins" />
          </View>
          <SegmentedControl
            options={[
              { label: 'Option A', value: 'a' },
              { label: 'Option B', value: 'b' },
            ]}
            value={segment}
            onChange={setSegment}
            accessibilityLabel="Demo options"
          />
          <NumberField
            label="Purchase Price"
            value={price}
            onChangeValue={setPrice}
            prefix="$"
            min={0}
            max={500000}
            helpText="Total upfront price including taxes."
          />
          <SliderField
            label="Ownership Years"
            value={years}
            onChangeValue={setYears}
            min={1}
            max={10}
            step={1}
            suffix="yrs"
          />
          <RotaryDial
            label="Precision Ownership Dial"
            value={years}
            onChangeValue={setYears}
            min={1}
            max={10}
            step={1}
            suffix="yrs"
            helpText="Drag dial or tap +/- steps"
          />
          <MechanicalToggle
            label="Include Sales Tax / GST"
            value={includeTax}
            onChange={setIncludeTax}
          />
          <ExpandableCostLayer title="Optional Cost Layer" countLabel="1 item">
            <NumberField
              label="Extended Warranty"
              value={0}
              onChangeValue={() => {}}
              prefix="$"
            />
          </ExpandableCostLayer>
        </Card>

        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Signature Interactions (Engine-Driven)
          </Text>
          <SliderField
            label="Value of 1 Hour of Time (Flip at ₹109.09/hr)"
            value={timeValue}
            onChangeValue={setTimeValue}
            min={0}
            max={300}
            step={10}
            prefix="₹"
          />
          <DecisionBalance
            labelA="Job A"
            valueA={formatMoney(
              jobPreview.value.jobA.netValueAtRate,
              'INR',
              'en-IN',
            )}
            subtextA={`${jobPreview.value.jobA.committedHours} hrs/mo`}
            labelB="Job B"
            valueB={formatMoney(
              jobPreview.value.jobB.netValueAtRate,
              'INR',
              'en-IN',
            )}
            subtextB={`${jobPreview.value.jobB.committedHours} hrs/mo`}
            winner={jobPreview.value.winnerByTimeValue}
            thresholdText={jobPreview.value.headlineMessage}
          />
          <BreakEvenTimeline
            labelA="Option A"
            labelB="Option B"
            seriesA={seriesA}
            seriesB={seriesB}
            crossoverMonth={20}
            currency="USD"
            locale="en-US"
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing[4],
  },
  sectionCard: {
    gap: spacing[3],
  },
  groupTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  swatchItem: {
    width: 110,
    gap: 4,
  },
  swatchBox: {
    height: 44,
    borderRadius: radius.sharp,
    borderWidth: 1,
  },
  swatchLabel: {
    fontSize: typography.sizes.xs,
  },
  swatchHex: {
    fontSize: typography.sizes.xs,
    fontVariant: ['tabular-nums'],
  },
  variantRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  variantCard: {
    flex: 1,
    minWidth: 220,
    gap: spacing[2],
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
