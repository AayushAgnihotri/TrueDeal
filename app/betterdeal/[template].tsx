import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Copy } from 'lucide-react-native';
import {
  Button,
  Card,
  LiveResultBar,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
  TemplateForm,
} from '@/src/components';
import {
  compareDeviceProducts,
  compareJobs,
  compareRentVsBuy,
  compareSubscriptionPlans,
  evaluateRepairVsReplace,
  evaluateThreeWayBuyRentLease,
  formatMoney,
} from '@/src/engine';
import { en } from '@/src/i18n/en';
import { NumericMap, TemplateId, useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { getTemplateDefaults, TEMPLATES } from '@/src/templates';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const ROUTE_TO_TEMPLATE: Record<string, TemplateId> = {
  product: 'compare-product',
  subscription: 'compare-subscription',
  job: 'job',
  'rent-vs-buy': 'rent-vs-buy',
  'repair-vs-replace': 'repair-vs-replace',
  'buy-rent-lease': 'buy-rent-lease',
};

function computeBetterDealPreview(
  templateId: TemplateId,
  optionAName: string,
  optionBName: string,
  a: NumericMap,
  b: NumericMap,
  valueOfTimePerHour: number,
  currency: string,
  locale: string,
): {
  primaryLabel: string;
  primaryValue: string;
  secondaryText: string;
  winnerLabel?: string;
  warnings: string[];
} {
  try {
    if (templateId === 'rent-vs-buy') {
      const res = compareRentVsBuy({
        monthlyRent: a.monthlyRent ?? 0,
        annualRentIncreasePct: a.annualRentIncreasePct ?? 3,
        homePrice: a.homePrice ?? 0,
        downPaymentPct: a.downPaymentPct ?? 20,
        mortgageRatePct: a.mortgageRatePct ?? 6.5,
        loanYears: a.loanYears ?? 30,
        annualPropertyTax: a.annualPropertyTax ?? 0,
        annualMaintenance: a.annualMaintenance ?? 0,
        homeAppreciationPct: a.homeAppreciationPct ?? 3.5,
        ownershipYears: a.ownershipYears ?? 7,
        downPaymentOpportunityReturnPct:
          a.downPaymentOpportunityReturnPct ?? 6,
        closingCostPct: a.closingCostPct ?? 3,
        sellingCostPct: a.sellingCostPct ?? 6,
      });
      const winnerLabel =
        res.value.winner === 'a'
          ? 'Rent wins'
          : res.value.winner === 'b'
            ? 'Buy wins'
            : 'Tie';
      return {
        primaryLabel: 'Net difference',
        primaryValue: formatMoney(res.value.differenceTotal, currency, locale),
        secondaryText: res.value.headlineMessage,
        winnerLabel,
        warnings: res.warnings,
      };
    }

    if (templateId === 'repair-vs-replace') {
      const res = evaluateRepairVsReplace({
        repairCost: a.repairCost ?? 0,
        currentItemResaleNow: a.currentItemResaleNow ?? 0,
        expectedRemainingMonthsAfterRepair:
          a.expectedRemainingMonthsAfterRepair ?? 18,
        monthlyUpkeepCurrent: a.monthlyUpkeepCurrent ?? 0,
        newItemPrice: a.newItemPrice ?? 0,
        newItemLifespanMonths: a.newItemLifespanMonths ?? 60,
        newItemMonthlyUpkeep: a.newItemMonthlyUpkeep ?? 0,
        newItemResaleAtEnd: a.newItemResaleAtEnd ?? 0,
        horizonMonths: a.horizonMonths ?? 24,
      });
      const winnerLabel =
        res.value.winner === 'repair'
          ? 'Repair wins'
          : res.value.winner === 'replace'
            ? 'Replace wins'
            : 'Tie';
      return {
        primaryLabel: 'Net savings',
        primaryValue: formatMoney(res.value.savings, currency, locale),
        secondaryText: res.value.headlineMessage,
        winnerLabel,
        warnings: res.warnings,
      };
    }

    if (templateId === 'buy-rent-lease') {
      const res = evaluateThreeWayBuyRentLease({
        ownershipYears: a.ownershipYears ?? 3,
        buyPrice: a.buyPrice ?? 0,
        buyMonthlyUpkeep: a.buyMonthlyUpkeep ?? 0,
        buyResaleValue: a.buyResaleValue ?? 0,
        rentDeposit: a.rentDeposit ?? 0,
        rentMonthlyFee: a.rentMonthlyFee ?? 0,
        leaseDownPayment: a.leaseDownPayment ?? 0,
        leaseMonthlyPayment: a.leaseMonthlyPayment ?? 0,
        leaseEndFee: a.leaseEndFee ?? 0,
      });
      return {
        primaryLabel: '3-Way Winner',
        primaryValue: res.value.winnerName,
        secondaryText: res.value.headlineMessage,
        winnerLabel: `${res.value.winnerName} #1`,
        warnings: res.warnings,
      };
    }

    if (templateId === 'compare-subscription') {
      const res = compareSubscriptionPlans({
        monthlyPrice: a.monthlyPrice ?? 0,
        annualPrice: a.annualPrice ?? 0,
        months: Math.max(1, Math.round(a.months ?? 12)),
      });
      const winnerLabel =
        res.value.status === 'annual_cheaper'
          ? 'Annual wins'
          : res.value.status === 'monthly_cheaper'
            ? 'Monthly wins'
            : 'Tie';
      return {
        primaryLabel: 'Annual vs Monthly',
        primaryValue: formatMoney(
          Math.abs(res.value.savingWithAnnual),
          currency,
          locale,
        ),
        secondaryText: res.value.message,
        winnerLabel,
        warnings: res.warnings,
      };
    }

    if (templateId === 'job') {
      const res = compareJobs(
        {
          monthlySalary: a.monthlySalary ?? 0,
          monthlyBenefitsValue: a.monthlyBenefitsValue ?? 0,
          commuteCostPerMonth: a.commuteCostPerMonth ?? 0,
          workHoursPerDay: a.workHoursPerDay ?? 8,
          commuteHoursPerDay: a.commuteHoursPerDay ?? 0,
          workDaysPerMonth: a.workDaysPerMonth ?? 22,
          otherMonthlyCosts: a.otherMonthlyCosts ?? 0,
        },
        {
          monthlySalary: b.monthlySalary ?? 0,
          monthlyBenefitsValue: b.monthlyBenefitsValue ?? 0,
          commuteCostPerMonth: b.commuteCostPerMonth ?? 0,
          workHoursPerDay: b.workHoursPerDay ?? 8,
          commuteHoursPerDay: b.commuteHoursPerDay ?? 0,
          workDaysPerMonth: b.workDaysPerMonth ?? 22,
          otherMonthlyCosts: b.otherMonthlyCosts ?? 0,
        },
        valueOfTimePerHour,
      );

      const winnerLabel =
        res.value.winnerByTimeValue === 'a'
          ? `${optionAName} wins`
          : res.value.winnerByTimeValue === 'b'
            ? `${optionBName} wins`
            : 'Tie';

      const thresholdText =
        res.value.valueOfTimeThreshold !== null
          ? `Flip point: ${formatMoney(res.value.valueOfTimeThreshold, currency, locale)}/hr`
          : res.value.headlineMessage;

      return {
        primaryLabel: 'Net / month (A vs B)',
        primaryValue: `${formatMoney(res.value.jobA.netMonthly, currency, locale)} vs ${formatMoney(res.value.jobB.netMonthly, currency, locale)}`,
        secondaryText: thresholdText,
        winnerLabel,
        warnings: res.warnings,
      };
    }

    const res = compareDeviceProducts(
      {
        purchasePrice: a.purchasePrice ?? 0,
        accessories: a.accessories ?? 0,
        setupOneTime: a.setupOneTime ?? 0,
        extendedWarranty: a.extendedWarranty ?? 0,
        monthlyRecurring: a.monthlyRecurring ?? 0,
        expectedRepairs: a.expectedRepairs ?? 0,
        ownershipYears: a.ownershipYears ?? 3,
        resaleValue: a.resaleValue ?? 0,
        hoursPerDay: a.hoursPerDay ? a.hoursPerDay : undefined,
        usesPerYear: a.usesPerYear ? a.usesPerYear : undefined,
      },
      {
        purchasePrice: b.purchasePrice ?? 0,
        accessories: b.accessories ?? 0,
        setupOneTime: b.setupOneTime ?? 0,
        extendedWarranty: b.extendedWarranty ?? 0,
        monthlyRecurring: b.monthlyRecurring ?? 0,
        expectedRepairs: b.expectedRepairs ?? 0,
        ownershipYears: a.ownershipYears ?? 3,
        resaleValue: b.resaleValue ?? 0,
        hoursPerDay: b.hoursPerDay ? b.hoursPerDay : undefined,
        usesPerYear: b.usesPerYear ? b.usesPerYear : undefined,
      },
    );

    const winnerLabel =
      res.value.winner === 'a'
        ? `${optionAName} wins`
        : res.value.winner === 'b'
          ? `${optionBName} wins`
          : 'Tie';

    return {
      primaryLabel: 'Difference (total)',
      primaryValue: formatMoney(res.value.differenceTotal, currency, locale),
      secondaryText: res.value.breakEvenMessage,
      winnerLabel,
      warnings: res.warnings,
    };
  } catch (err) {
    return {
      primaryLabel: 'Comparison',
      primaryValue: '—',
      secondaryText: err instanceof Error ? err.message : 'Check inputs',
      warnings: [],
    };
  }
}

export default function BetterDealTemplateScreen() {
  const { template } = useLocalSearchParams<{ template: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { currency, locale, defaultTimeValue } = useSettingsStore();
  const {
    forms,
    compareForms,
    initForm,
    setField,
    initCompareForm,
    setCompareField,
    setCompareOptionName,
    setCompareTimeValue,
    copyAToB,
    setActiveDraft,
  } = useInputsStore();

  const [activeSide, setActiveSide] = useState<'a' | 'b'>('a');

  const rawKey = Array.isArray(template) ? template[0] : template;
  const templateId = rawKey ? ROUTE_TO_TEMPLATE[rawKey] : undefined;
  const templateDef = templateId ? TEMPLATES[templateId] : undefined;

  const isSinglePlanCompare =
    templateId === 'compare-subscription' ||
    templateId === 'rent-vs-buy' ||
    templateId === 'repair-vs-replace' ||
    templateId === 'buy-rent-lease';

  useEffect(() => {
    if (!templateDef) return;
    if (isSinglePlanCompare) {
      initForm(templateDef.id, getTemplateDefaults(templateDef, currency));
    } else {
      const defA = getTemplateDefaults(templateDef, currency, 'a');
      const defB = getTemplateDefaults(templateDef, currency, 'b');
      const defaultRate =
        templateDef.id === 'job'
          ? defaultTimeValue
          : currency === 'INR'
            ? (templateDef.defaultTimeValueInr ?? 0)
            : (templateDef.defaultTimeValue ?? 0);
      initCompareForm(
        templateDef.id,
        defA,
        defB,
        templateDef.defaultOptionAName ?? 'Option A',
        templateDef.defaultOptionBName ?? 'Option B',
        defaultRate,
      );
    }
  }, [
    templateDef,
    isSinglePlanCompare,
    currency,
    defaultTimeValue,
    initForm,
    initCompareForm,
  ]);

  const compareState = useMemo(() => {
    if (!templateDef) {
      return {
        optionAName: 'Option A',
        optionBName: 'Option B',
        a: {} as NumericMap,
        b: {} as NumericMap,
        valueOfTimePerHour: 0,
      };
    }
    if (isSinglePlanCompare) {
      return {
        optionAName: templateDef.defaultOptionAName ?? 'Monthly',
        optionBName: templateDef.defaultOptionBName ?? 'Annual',
        a: forms[templateDef.id] ?? getTemplateDefaults(templateDef, currency),
        b: {} as NumericMap,
        valueOfTimePerHour: 0,
      };
    }
    return (
      compareForms[templateDef.id] ?? {
        optionAName: templateDef.defaultOptionAName ?? 'Option A',
        optionBName: templateDef.defaultOptionBName ?? 'Option B',
        a: getTemplateDefaults(templateDef, currency, 'a'),
        b: getTemplateDefaults(templateDef, currency, 'b'),
        valueOfTimePerHour:
          currency === 'INR'
            ? (templateDef.defaultTimeValueInr ?? 0)
            : (templateDef.defaultTimeValue ?? 0),
      }
    );
  }, [templateDef, isSinglePlanCompare, forms, compareForms, currency]);

  const [debounced, setDebounced] = useState(compareState);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(compareState), 150);
    return () => clearTimeout(timer);
  }, [compareState]);

  const preview = useMemo(() => {
    if (!templateDef) {
      return {
        primaryLabel: '',
        primaryValue: '—',
        secondaryText: '',
        warnings: [] as string[],
      };
    }
    return computeBetterDealPreview(
      templateDef.id,
      debounced.optionAName,
      debounced.optionBName,
      debounced.a,
      debounced.b,
      debounced.valueOfTimePerHour,
      currency,
      locale,
    );
  }, [templateDef, debounced, currency, locale]);

  if (!templateDef) {
    return (
      <Screen>
        <SectionHeader title={en.notFound.title} subtitle={en.notFound.body} />
        <Button label={en.notFound.goHome} onPress={() => router.replace('/app' as never)} />
      </Screen>
    );
  }

  const isWide = width >= layout.tabletBreakpoint;
  const timePresets = currency === 'INR' ? [0, 100, 250, 500] : [0, 15, 30, 50];

  const handleViewResult = () => {
    setActiveDraft({
      templateId: templateDef.id,
      optionAName: compareState.optionAName,
      optionBName: compareState.optionBName,
      optionA: compareState.a,
      optionB: isSinglePlanCompare ? undefined : compareState.b,
      valueOfTimePerHour: compareState.valueOfTimePerHour,
    });
    router.push('/result/draft');
  };

  return (
    <Screen
      footer={
        <LiveResultBar
          primaryLabel={preview.primaryLabel}
          primaryValue={preview.primaryValue}
          secondaryText={preview.secondaryText}
          winnerLabel={preview.winnerLabel}
          ctaLabel={en.form.viewResult}
          onPressCta={handleViewResult}
        />
      }
    >
      <View style={styles.header}>
        <Pill label={`BetterDeal · ${rawKey}`} tone="primary" />
        <SectionHeader
          title={templateDef.title}
          subtitle={templateDef.subtitle}
          action={
            !isSinglePlanCompare ? (
              <Button
                label={en.form.copyAToB}
                variant="secondary"
                onPress={() => copyAToB(templateDef.id)}
                icon={<Copy size={15} color={colors.text} />}
              />
            ) : undefined
          }
        />
      </View>

      {templateDef.id === 'job' ? (
        <Card style={styles.timeCard}>
          <SliderField
            label="How much is 1 hour of your free time worth?"
            value={compareState.valueOfTimePerHour}
            onChangeValue={(val) => setCompareTimeValue(templateDef.id, val)}
            min={0}
            max={currency === 'INR' ? 2000 : 200}
            step={currency === 'INR' ? 25 : 5}
            prefix={currency}
            helpText="Used to weigh extra commute/work hours against higher pay."
          />
          <View style={styles.presetsRow}>
            {timePresets.map((preset) => (
              <Button
                key={preset}
                label={formatMoney(preset, currency, locale)}
                variant={
                  compareState.valueOfTimePerHour === preset
                    ? 'primary'
                    : 'secondary'
                }
                onPress={() => setCompareTimeValue(templateDef.id, preset)}
              />
            ))}
          </View>
        </Card>
      ) : null}

      {isSinglePlanCompare ? (
        <TemplateForm
          template={templateDef}
          values={compareState.a}
          onChangeField={(key, val) => setField(templateDef.id, key, val)}
          warnings={preview.warnings}
        />
      ) : isWide ? (
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Card style={styles.nameCard}>
              <Text
                style={[
                  styles.nameLabel,
                  { color: colors.textMuted, fontFamily: typography.fonts.medium },
                ]}
              >
                Option A name
              </Text>
              <TextInput
                value={compareState.optionAName}
                onChangeText={(txt) =>
                  setCompareOptionName(templateDef.id, 'a', txt)
                }
                accessibilityLabel="Option A name"
                style={[
                  styles.nameInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              />
            </Card>
            <TemplateForm
              template={templateDef}
              values={compareState.a}
              onChangeField={(key, val) =>
                setCompareField(templateDef.id, 'a', key, val)
              }
              compact
            />
          </View>

          <View style={styles.col}>
            <Card style={styles.nameCard}>
              <Text
                style={[
                  styles.nameLabel,
                  { color: colors.textMuted, fontFamily: typography.fonts.medium },
                ]}
              >
                Option B name
              </Text>
              <TextInput
                value={compareState.optionBName}
                onChangeText={(txt) =>
                  setCompareOptionName(templateDef.id, 'b', txt)
                }
                accessibilityLabel="Option B name"
                style={[
                  styles.nameInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              />
            </Card>
            <TemplateForm
              template={templateDef}
              values={compareState.b}
              onChangeField={(key, val) =>
                setCompareField(templateDef.id, 'b', key, val)
              }
              warnings={preview.warnings}
              compact
            />
          </View>
        </View>
      ) : (
        <View style={styles.phoneStack}>
          <SegmentedControl
            options={[
              { label: compareState.optionAName || 'Option A', value: 'a' },
              { label: compareState.optionBName || 'Option B', value: 'b' },
            ]}
            value={activeSide}
            onChange={setActiveSide}
            accessibilityLabel="Select option A or B"
          />
          <Card style={styles.nameCard}>
            <Text
              style={[
                styles.nameLabel,
                { color: colors.textMuted, fontFamily: typography.fonts.medium },
              ]}
            >
              {activeSide === 'a' ? 'Option A name' : 'Option B name'}
            </Text>
            <TextInput
              value={
                activeSide === 'a'
                  ? compareState.optionAName
                  : compareState.optionBName
              }
              onChangeText={(txt) =>
                setCompareOptionName(templateDef.id, activeSide, txt)
              }
              accessibilityLabel={`Option ${activeSide.toUpperCase()} name`}
              style={[
                styles.nameInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            />
          </Card>
          <TemplateForm
            template={templateDef}
            values={activeSide === 'a' ? compareState.a : compareState.b}
            onChangeField={(key, val) =>
              setCompareField(templateDef.id, activeSide, key, val)
            }
            warnings={preview.warnings}
            compact
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  timeCard: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing[4],
    alignItems: 'flex-start',
  },
  col: {
    flex: 1,
    gap: spacing[4],
  },
  phoneStack: {
    gap: spacing[4],
  },
  nameCard: {
    gap: spacing[1],
  },
  nameLabel: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  nameInput: {
    minHeight: layout.minTouchTarget,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    fontSize: typography.sizes.md,
  },
});
