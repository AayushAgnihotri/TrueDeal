import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Button,
  Card,
  LiveResultBar,
  Pill,
  Screen,
  SectionHeader,
  TemplateForm,
} from '@/src/components';
import {
  calculateApplianceTco,
  calculateCarTco,
  calculateDeviceTco,
  calculateSubscriptionTco,
  evaluateBillOptimizer,
  evaluateEducationRoi,
  formatMoney,
} from '@/src/engine';
import { en } from '@/src/i18n/en';
import { NumericMap, TemplateId, useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { getTemplateDefaults, TEMPLATES } from '@/src/templates';
import { layout, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const TRUECOST_IDS = new Set<TemplateId>([
  'device',
  'appliance',
  'subscription',
  'car',
  'bill-optimizer',
  'education-roi',
]);

function computeTrueCostPreview(
  templateId: TemplateId,
  values: NumericMap,
  currency: string,
  locale: string,
): {
  primaryLabel: string;
  primaryValue: string;
  secondaryText: string;
  warnings: string[];
} {
  try {
    if (templateId === 'device') {
      const res = calculateDeviceTco({
        purchasePrice: values.purchasePrice ?? 0,
        accessories: values.accessories ?? 0,
        setupOneTime: values.setupOneTime ?? 0,
        extendedWarranty: values.extendedWarranty ?? 0,
        monthlyRecurring: values.monthlyRecurring ?? 0,
        expectedRepairs: values.expectedRepairs ?? 0,
        ownershipYears: values.ownershipYears ?? 3,
        resaleValue: values.resaleValue ?? 0,
        hoursPerDay: values.hoursPerDay ? values.hoursPerDay : undefined,
        usesPerYear: values.usesPerYear ? values.usesPerYear : undefined,
      });
      return {
        primaryLabel: 'True Cost / month',
        primaryValue: formatMoney(res.value.perMonth, currency, locale),
        secondaryText: `Total ${formatMoney(res.value.totalCost, currency, locale)} · ${formatMoney(res.value.perDay, currency, locale)}/day`,
        warnings: res.warnings,
      };
    }

    if (templateId === 'appliance') {
      const res = calculateApplianceTco({
        purchasePrice: values.purchasePrice ?? 0,
        installation: values.installation ?? 0,
        powerWatts: values.powerWatts ?? 0,
        hoursPerDay: values.hoursPerDay ?? 0,
        daysPerYear: values.daysPerYear ?? 365,
        tariffPerKWh: values.tariffPerKWh ?? 0,
        annualMaintenance: values.annualMaintenance ?? 0,
        expectedRepairs: values.expectedRepairs ?? 0,
        ownershipYears: values.ownershipYears ?? 5,
        resaleValue: values.resaleValue ?? 0,
        ratedKWhPerYear: values.ratedKWhPerYear ? values.ratedKWhPerYear : undefined,
      });
      return {
        primaryLabel: 'True Cost / month',
        primaryValue: formatMoney(res.value.perMonth, currency, locale),
        secondaryText: `Total ${formatMoney(res.value.totalCost, currency, locale)} · Energy ${formatMoney(res.value.energyCost, currency, locale)}`,
        warnings: res.warnings,
      };
    }

    if (templateId === 'car') {
      const res = calculateCarTco({
        purchasePrice: values.purchasePrice ?? 0,
        annualFuelCost: values.annualFuelCost ?? 0,
        annualInsurance: values.annualInsurance ?? 0,
        annualMaintenance: values.annualMaintenance ?? 0,
        annualTaxRegistration: values.annualTaxRegistration ?? 0,
        ownershipYears: values.ownershipYears ?? 5,
        resaleValue: values.resaleValue ?? 0,
        annualDistance: values.annualDistance ? values.annualDistance : undefined,
        downPaymentPct: values.downPaymentPct ?? 100,
        loanAprPct: values.loanAprPct ?? 0,
        loanYears: values.loanYears ?? 5,
        annualCostInflationPct: values.annualCostInflationPct ?? 0,
      });
      return {
        primaryLabel: 'True Cost / month',
        primaryValue: formatMoney(res.value.perMonth, currency, locale),
        secondaryText: `Total ${formatMoney(res.value.totalCost, currency, locale)} · ${formatMoney(res.value.perDay, currency, locale)}/day`,
        warnings: res.warnings,
      };
    }

    if (templateId === 'bill-optimizer') {
      const res = evaluateBillOptimizer({
        currentMonthlyBill: values.currentMonthlyBill ?? 0,
        newMonthlyBill: values.newMonthlyBill ?? 0,
        switchingFee: values.switchingFee ?? 0,
        earlyTerminationFee: values.earlyTerminationFee ?? 0,
        contractMonths: Math.max(1, Math.round(values.contractMonths ?? 24)),
        annualRateIncreasePct: values.annualRateIncreasePct ?? 0,
      });
      return {
        primaryLabel: res.value.worthSwitching ? 'Net Savings' : 'Net Difference',
        primaryValue: formatMoney(
          Math.abs(res.value.netSavings),
          currency,
          locale,
        ),
        secondaryText: res.value.headlineMessage,
        warnings: res.warnings,
      };
    }

    if (templateId === 'education-roi') {
      const res = evaluateEducationRoi({
        tuitionAndFees: values.tuitionAndFees ?? 0,
        booksAndSupplies: values.booksAndSupplies ?? 0,
        programMonths: values.programMonths ?? 6,
        foregoneMonthlyIncome: values.foregoneMonthlyIncome ?? 0,
        expectedMonthlySalaryIncrease:
          values.expectedMonthlySalaryIncrease ?? 0,
        evaluationYears: values.evaluationYears ?? 5,
        annualRaisePct: values.annualRaisePct ?? 3,
      });
      return {
        primaryLabel: 'Net Education ROI',
        primaryValue: formatMoney(res.value.netRoiAmount, currency, locale),
        secondaryText: res.value.headlineMessage,
        warnings: res.warnings,
      };
    }

    const res = calculateSubscriptionTco({
      monthlyPrice: values.monthlyPrice ?? 0,
      durationMonths: Math.max(1, Math.round(values.durationMonths ?? 12)),
      annualIncreasePct: values.annualIncreasePct ?? 0,
      usesPerMonth: values.usesPerMonth ?? 0,
      monthsActuallyUsed:
        values.monthsActuallyUsed !== undefined
          ? Math.round(values.monthsActuallyUsed)
          : undefined,
    });
    return {
      primaryLabel: 'Average / month',
      primaryValue: formatMoney(res.value.averagePerMonth, currency, locale),
      secondaryText: `Total ${formatMoney(res.value.totalCost, currency, locale)} · Per use ${formatMoney(res.value.costPerUse, currency, locale)}`,
      warnings: res.warnings,
    };
  } catch (err) {
    return {
      primaryLabel: 'True Cost',
      primaryValue: '—',
      secondaryText: err instanceof Error ? err.message : 'Check inputs',
      warnings: [],
    };
  }
}

export default function TrueCostTemplateScreen() {
  const { template } = useLocalSearchParams<{ template: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { currency, locale } = useSettingsStore();
  const { forms, initForm, setField, setActiveDraft } = useInputsStore();

  const rawKey = Array.isArray(template) ? template[0] : template;
  const templateId = rawKey as TemplateId;
  const isValid = Boolean(rawKey && TRUECOST_IDS.has(templateId));
  const templateDef = isValid ? TEMPLATES[templateId] : undefined;

  useEffect(() => {
    if (templateDef) {
      initForm(templateDef.id, getTemplateDefaults(templateDef, currency));
    }
  }, [templateDef, currency, initForm]);

  const currentValues = useMemo(() => {
    if (!templateDef) return {};
    return forms[templateDef.id] ?? getTemplateDefaults(templateDef, currency);
  }, [forms, templateDef, currency]);

  const [debouncedValues, setDebouncedValues] = useState<NumericMap>(currentValues);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValues(currentValues);
    }, 150);
    return () => clearTimeout(timer);
  }, [currentValues]);

  const preview = useMemo(() => {
    if (!templateDef) {
      return {
        primaryLabel: '',
        primaryValue: '—',
        secondaryText: '',
        warnings: [],
      };
    }
    return computeTrueCostPreview(templateDef.id, debouncedValues, currency, locale);
  }, [templateDef, debouncedValues, currency, locale]);

  if (!templateDef) {
    return (
      <Screen>
        <SectionHeader title={en.notFound.title} subtitle={en.notFound.body} />
        <Button label={en.notFound.goHome} onPress={() => router.replace('/app' as never)} />
      </Screen>
    );
  }

  const isDesktop = width >= layout.desktopBreakpoint;

  const handleViewResult = () => {
    setActiveDraft({
      templateId: templateDef.id,
      optionAName: templateDef.title,
      optionBName: '',
      optionA: currentValues,
    });
    router.push('/result/draft');
  };

  return (
    <Screen
      footer={
        isDesktop ? undefined : (
          <LiveResultBar
            primaryLabel={preview.primaryLabel}
            primaryValue={preview.primaryValue}
            secondaryText={preview.secondaryText}
            ctaLabel={en.form.viewResult}
            onPressCta={handleViewResult}
          />
        )
      }
    >
      <View style={styles.header}>
        <Pill label={`TrueCost · ${templateDef.id}`} tone="primary" />
        <SectionHeader
          title={templateDef.title}
          subtitle={templateDef.subtitle}
        />
      </View>

      <View style={[styles.layoutRow, isDesktop && styles.layoutRowDesktop]}>
        <View style={styles.formCol}>
          <TemplateForm
            template={templateDef}
            values={currentValues}
            onChangeField={(key, val) => setField(templateDef.id, key, val)}
            warnings={preview.warnings}
          />
        </View>

        {isDesktop ? (
          <View style={styles.sideCol}>
            <Card style={styles.sideCard}>
              <Text
                style={[
                  styles.sideLabel,
                  { color: colors.textMuted, fontFamily: typography.fonts.medium },
                ]}
              >
                {preview.primaryLabel}
              </Text>
              <Text
                style={[
                  styles.sideValue,
                  { color: colors.text, fontFamily: typography.fonts.bold },
                ]}
              >
                {preview.primaryValue}
              </Text>
              <Text
                style={[
                  styles.sideSecondary,
                  { color: colors.textMuted, fontFamily: typography.fonts.regular },
                ]}
              >
                {preview.secondaryText}
              </Text>
              <Button
                label={en.form.viewResult}
                fullWidth
                onPress={handleViewResult}
              />
            </Card>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  layoutRow: {
    gap: spacing[6],
  },
  layoutRowDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  formCol: {
    flex: 1,
  },
  sideCol: {
    width: 340,
  },
  sideCard: {
    gap: spacing[3],
  },
  sideLabel: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  sideValue: {
    fontSize: typography.sizes['2xl'],
    lineHeight: typography.lineHeights['2xl'],
    fontVariant: ['tabular-nums'],
  },
  sideSecondary: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
});
