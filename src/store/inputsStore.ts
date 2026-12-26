import { create } from 'zustand';

export type TemplateId =
  | 'device'
  | 'appliance'
  | 'subscription'
  | 'car'
  | 'bill-optimizer'
  | 'education-roi'
  | 'compare-product'
  | 'compare-subscription'
  | 'job'
  | 'rent-vs-buy'
  | 'repair-vs-replace'
  | 'buy-rent-lease';

export type NumericMap = Record<string, number>;

export interface DraftCalculation {
  templateId: TemplateId;
  optionAName: string;
  optionBName: string;
  optionA: NumericMap;
  optionB?: NumericMap;
  valueOfTimePerHour?: number;
}

interface InputsState {
  forms: Partial<Record<TemplateId, NumericMap>>;
  compareForms: Partial<
    Record<
      TemplateId,
      {
        optionAName: string;
        optionBName: string;
        a: NumericMap;
        b: NumericMap;
        valueOfTimePerHour: number;
      }
    >
  >;
  activeDraft: DraftCalculation | null;
  setField: (templateId: TemplateId, key: string, value: number) => void;
  initForm: (templateId: TemplateId, defaults: NumericMap) => void;
  replaceForm: (templateId: TemplateId, values: NumericMap) => void;
  setCompareField: (
    templateId: TemplateId,
    side: 'a' | 'b',
    key: string,
    value: number,
  ) => void;
  setCompareOptionName: (
    templateId: TemplateId,
    side: 'a' | 'b',
    name: string,
  ) => void;
  setCompareTimeValue: (templateId: TemplateId, rate: number) => void;
  initCompareForm: (
    templateId: TemplateId,
    defaultsA: NumericMap,
    defaultsB: NumericMap,
    optionAName?: string,
    optionBName?: string,
    valueOfTimePerHour?: number,
  ) => void;
  copyAToB: (templateId: TemplateId) => void;
  setActiveDraft: (draft: DraftCalculation | null) => void;
}

export const useInputsStore = create<InputsState>((set) => ({
  forms: {},
  compareForms: {},
  activeDraft: null,
  setField: (templateId, key, value) =>
    set((state) => ({
      forms: {
        ...state.forms,
        [templateId]: {
          ...(state.forms[templateId] ?? {}),
          [key]: value,
        },
      },
    })),
  initForm: (templateId, defaults) =>
    set((state) => {
      if (state.forms[templateId]) return state;
      return {
        forms: {
          ...state.forms,
          [templateId]: { ...defaults },
        },
      };
    }),
  replaceForm: (templateId, values) =>
    set((state) => ({
      forms: {
        ...state.forms,
        [templateId]: { ...values },
      },
    })),
  setCompareField: (templateId, side, key, value) =>
    set((state) => {
      const current = state.compareForms[templateId] ?? {
        optionAName: 'Option A',
        optionBName: 'Option B',
        a: {},
        b: {},
        valueOfTimePerHour: 0,
      };
      return {
        compareForms: {
          ...state.compareForms,
          [templateId]: {
            ...current,
            [side]: {
              ...current[side],
              [key]: value,
            },
          },
        },
      };
    }),
  setCompareOptionName: (templateId, side, name) =>
    set((state) => {
      const current = state.compareForms[templateId] ?? {
        optionAName: 'Option A',
        optionBName: 'Option B',
        a: {},
        b: {},
        valueOfTimePerHour: 0,
      };
      return {
        compareForms: {
          ...state.compareForms,
          [templateId]: {
            ...current,
            [side === 'a' ? 'optionAName' : 'optionBName']: name,
          },
        },
      };
    }),
  setCompareTimeValue: (templateId, rate) =>
    set((state) => {
      const current = state.compareForms[templateId] ?? {
        optionAName: 'Option A',
        optionBName: 'Option B',
        a: {},
        b: {},
        valueOfTimePerHour: 0,
      };
      return {
        compareForms: {
          ...state.compareForms,
          [templateId]: {
            ...current,
            valueOfTimePerHour: rate,
          },
        },
      };
    }),
  initCompareForm: (
    templateId,
    defaultsA,
    defaultsB,
    optionAName = 'Option A',
    optionBName = 'Option B',
    valueOfTimePerHour = 0,
  ) =>
    set((state) => {
      if (state.compareForms[templateId]) return state;
      return {
        compareForms: {
          ...state.compareForms,
          [templateId]: {
            optionAName,
            optionBName,
            a: { ...defaultsA },
            b: { ...defaultsB },
            valueOfTimePerHour,
          },
        },
      };
    }),
  copyAToB: (templateId) =>
    set((state) => {
      const current = state.compareForms[templateId];
      if (!current) return state;
      return {
        compareForms: {
          ...state.compareForms,
          [templateId]: {
            ...current,
            b: { ...current.a },
          },
        },
      };
    }),
  setActiveDraft: (activeDraft) => set({ activeDraft }),
}));
