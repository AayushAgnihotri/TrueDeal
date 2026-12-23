import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { ExpandableCostLayer } from './ExpandableCostLayer';
import { NumberField } from './NumberField';
import { RotaryDial } from './RotaryDial';
import { SegmentedControl } from './SegmentedControl';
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

const DIAL_KEYS = new Set(['ownershipYears', 'durationMonths', 'months']);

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
  const { currency, locale } = useSettingsStore();
  const [formMode, setFormMode] = useState<'quick' | 'advanced'>('quick');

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

  const coreSections = useMemo(() => {
    const grouped = new Map<FieldSection, FieldDef[]>();
    for (const field of coreFields) {
      const list = grouped.get(field.section) ?? [];
      list.push(field);
      grouped.set(field.section, list);
    }
    return Array.from(grouped.entries());
  }, [coreFields]);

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

    if (!compact && DIAL_KEYS.has(field.key)) {
      return (
        <RotaryDial
          key={field.key}
          label={field.label}
          value={val}
          onChangeValue={(next) => onChangeField(field.key, next)}
          min={field.min}
          max={max}
          step={step}
          suffix={suffix}
          helpText={field.help}
        />
      );
    }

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
      {optionalFields.length > 0 ? (
        <SegmentedControl
          options={[
            { label: 'Quick (60s)', value: 'quick' },
            { label: `Advanced (+${optionalFields.length})`, value: 'advanced' },
          ]}
          value={formMode}
          onChange={setFormMode}
          accessibilityLabel="Calculator detail mode"
        />
      ) : null}

      {coreSections.map(([sectionKey, fields]) => (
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

      {formMode === 'advanced' && optionalFields.length > 0 ? (
        <ExpandableCostLayer
          title="Additional Cost Layers"
          countLabel={`${optionalFields.length} fields`}
          defaultOpen
        >
          {optionalFields.map(renderField)}
        </ExpandableCostLayer>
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
