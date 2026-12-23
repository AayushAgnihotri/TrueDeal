import { TemplateId } from '@/src/store/inputsStore';

export type FieldUnit =
  | 'money'
  | 'percent'
  | 'years'
  | 'months'
  | 'hours'
  | 'watts'
  | 'kwh'
  | 'count';

export type FieldSection =
  | 'purchase'
  | 'running'
  | 'ownership'
  | 'resale'
  | 'time';

export interface FieldDef {
  key: string;
  label: string;
  unit: FieldUnit;
  default: number;
  defaultInr?: number;
  min: number;
  max: number;
  maxInr?: number;
  step: number;
  stepInr?: number;
  help?: string;
  section: FieldSection;
  optional?: boolean;
  slider?: boolean;
}

export interface TemplateDef {
  id: TemplateId;
  module: 'truecost' | 'betterdeal';
  title: string;
  subtitle: string;
  fields: FieldDef[];
  defaultBOverrides?: Record<string, { default: number; defaultInr?: number }>;
  defaultOptionAName?: string;
  defaultOptionBName?: string;
  defaultTimeValue?: number;
  defaultTimeValueInr?: number;
}
