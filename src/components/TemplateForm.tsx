import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { en } from '@/src/i18n/en';
import { NumericMap } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import {
  FieldDef,
  FieldSection,
  getFieldMax,
  getFieldStep,
  SECTION_LABELS,
  TemplateDef,
} from '@/src/templates';
import { layout, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Button } from './Button';
import { Card } from './Card';
import { NumberField } from './NumberField';
import { Pill } from './Pill';
import { SliderField } from './SliderField';

interface TemplateFormProps {
  template: TemplateDef;
  values: NumericMap;
  onChangeField: (key: string, value: number) => void;
  warnings?: string[];
  compact?: boolean;
}

const UNIT_SUFFIX: Record<FieldDef['unit'], string | undefined> = {
  money: undefined,
  percent: '%',
  years: 'yrs',
  months: 'mo',
  hours: 'hrs',
  watts: 'W',
  kwh: 'kWh',
  count: undefined,
};

function getCurrencySymbol(currency: string, locale: string): string {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value ?? currency;
  } catch {
    return currency;
  }
}

export function TemplateForm({
  template,
  values,
  onChangeField,
  warnings = [],
  compact = false,
}: TemplateFormProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { currency, locale } = useSettingsStore();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  const isPhone = width < layout.tabletBreakpoint;
  const currencySymbol = useMemo(
    () => getCurrencySymbol(currency, locale),
    [currency, locale],
  );

  const coreFields = useMemo(
    () => template.fields.filter((f) => !f.optional),
    [template.fields],
  );
  const optionalFields = useMemo(
    () => template.fields.filter((f) => f.optional),
    [template.fields],
  );

  const sections = useMemo(() => {
    const visibleFields = showAdvanced
      ? template.fields
      : coreFields;
    const grouped = new Map<FieldSection, FieldDef[]>();
    for (const field of visibleFields) {
      const list = grouped.get(field.section) ?? [];
      list.push(field);
      grouped.set(field.section, list);
    }
    return Array.from(grouped.entries());
  }, [template.fields, coreFields, showAdvanced]);

  const useStepper = isPhone && !compact && showAdvanced && sections.length > 1;
  const safeStep = Math.min(activeStep, Math.max(0, sections.length - 1));
  const displayedSections = useStepper
    ? [sections[safeStep]]
    : sections;

  const renderField = (field: FieldDef) => {
    const val = values[field.key] ?? field.default;
    const max = getFieldMax(field, currency);
    const step = getFieldStep(field, currency);
    const prefix = field.unit === 'money' ? currencySymbol : undefined;
    const suffix = UNIT_SUFFIX[field.unit];
    const fieldWarning =
      field.key === 'resaleValue' &&
      val > (values.purchasePrice ?? 0) + (values.accessories ?? 0)
        ? 'Resale exceeds purchase price'
        : undefined;

    if (field.slider) {
      return (
        <SliderField
          key={field.key}
          label={field.label}
          value={val}
          onChangeValue={(next) => onChangeField(field.key, next)}
          min={field.min}
          max={max}
          step={step}
          prefix={prefix}
          suffix={suffix}
          helpText={field.help}
          warning={fieldWarning}
        />
      );
    }

    return (
      <NumberField
        key={field.key}
        label={field.label}
        value={val}
        onChangeValue={(next) => onChangeField(field.key, next)}
        min={field.min}
        max={max}
        prefix={prefix}
        suffix={suffix}
        helpText={field.help}
        warning={fieldWarning}
      />
    );
  };

  return (
    <View style={styles.container}>
      {useStepper ? (
        <View style={styles.stepperHeader}>
          <Pill
            label={`Step ${safeStep + 1} of ${sections.length}`}
            tone="primary"
          />
          <View style={styles.stepperButtons}>
            <Button
              label="Prev"
              variant="ghost"
              disabled={safeStep === 0}
              onPress={() => setActiveStep((s) => Math.max(0, s - 1))}
            />
            <Button
              label="Next"
              variant="ghost"
              disabled={safeStep >= sections.length - 1}
              onPress={() =>
                setActiveStep((s) => Math.min(sections.length - 1, s + 1))
              }
            />
          </View>
        </View>
      ) : null}

      {displayedSections.map(([sectionKey, fields]) => (
        <Card key={sectionKey} style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {SECTION_LABELS[sectionKey]}
          </Text>
          <View style={styles.fieldsStack}>{fields.map(renderField)}</View>
        </Card>
      ))}

      {optionalFields.length > 0 ? (
        <Button
          label={
            showAdvanced
              ? en.form.hideDetails
              : `${en.form.addDetails} (${optionalFields.length})`
          }
          variant="secondary"
          onPress={() => {
            setShowAdvanced((prev) => !prev);
            setActiveStep(0);
          }}
          icon={
            showAdvanced ? (
              <ChevronUp size={18} color={colors.text} />
            ) : (
              <ChevronDown size={18} color={colors.text} />
            )
          }
        />
      ) : null}

      {warnings.length > 0 ? (
        <Card
          style={[
            styles.warningBox,
            { borderColor: colors.warning, backgroundColor: colors.surfaceAlt },
          ]}
        >
          {warnings.map((w, idx) => (
            <Text
              key={`${idx}-${w}`}
              style={[
                styles.warningText,
                { color: colors.warning, fontFamily: typography.fonts.medium },
              ]}
            >
              {w}
            </Text>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing[4],
  },
  stepperHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  stepperButtons: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  sectionCard: {
    gap: spacing[3],
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  fieldsStack: {
    gap: spacing[3],
  },
  warningBox: {
    gap: spacing[1],
  },
  warningText: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
