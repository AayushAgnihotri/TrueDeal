import { create } from 'zustand';
import {
  buildEmptyPersonalContext,
  PersonalContext,
  upsertContextAssumption,
} from '@/src/engine/integration';
import { emitDomainMutation } from '@/src/services/sync/mutationBus';
import {
  loadPersonalContext,
  savePersonalContext,
} from '@/src/services/personalContextStorage';

interface PersonalContextState {
  context: PersonalContext;
  hydrated: boolean;
  hydrate: (fallbackCurrency?: string) => Promise<void>;
  updateFields: (
    patch: Partial<
      Pick<
        PersonalContext,
        | 'preferredCurrency'
        | 'monthlyIncome'
        | 'incomeFrequency'
        | 'fixedMonthlyExpenses'
        | 'variableMonthlyExpenses'
        | 'currentSavings'
        | 'outstandingDebt'
        | 'monthlyDebtRepayment'
        | 'valueOfTimePerHour'
      >
    >,
  ) => void;
  setAssumption: (
    params: Parameters<typeof upsertContextAssumption>[1],
  ) => void;
}

export const usePersonalContextStore = create<PersonalContextState>(
  (set, get) => ({
    context: buildEmptyPersonalContext('USD'),
    hydrated: false,
    hydrate: async (fallbackCurrency = 'USD') => {
      const loaded = await loadPersonalContext(fallbackCurrency);
      set({ context: loaded, hydrated: true });
    },
    updateFields: (patch) => {
      const now = new Date().toISOString();
      let next: PersonalContext = {
        ...get().context,
        ...patch,
        updatedAt: now,
      };
      if (patch.monthlyIncome !== undefined) {
        next = upsertContextAssumption(
          next,
          {
            key: 'monthlyIncome',
            category: 'income',
            label: 'Monthly income',
            value: patch.monthlyIncome,
            unit: next.preferredCurrency,
            frequency: next.incomeFrequency,
            sourceType: 'user_entered',
          },
          now,
        );
      }
      if (patch.fixedMonthlyExpenses !== undefined) {
        next = upsertContextAssumption(
          next,
          {
            key: 'fixedMonthlyExpenses',
            category: 'housing',
            label: 'Fixed monthly expenses',
            value: patch.fixedMonthlyExpenses,
            unit: next.preferredCurrency,
            frequency: 'monthly',
            sourceType: 'user_entered',
          },
          now,
        );
      }
      if (patch.currentSavings !== undefined) {
        next = upsertContextAssumption(
          next,
          {
            key: 'currentSavings',
            category: 'savings',
            label: 'Current savings',
            value: patch.currentSavings,
            unit: next.preferredCurrency,
            sourceType: 'user_entered',
          },
          now,
        );
      }
      set({ context: next });
      void savePersonalContext(next);
      emitDomainMutation({
        recordKind: 'context',
        localId: 'personal-context',
        title: 'Personal Context',
        operation: 'UPDATE',
        payload: next,
      });
    },
    setAssumption: (params) => {
      const next = upsertContextAssumption(get().context, params);
      set({ context: next });
      void savePersonalContext(next);
      emitDomainMutation({
        recordKind: 'context',
        localId: 'personal-context',
        title: 'Personal Context',
        operation: 'UPDATE',
        payload: next,
      });
    },
  }),
);
