import { projectAlternative } from './projection';
import {
  AlternativeProjection,
  TwinSimulation,
  TwinStressConfig,
} from './types';

export const DEFAULT_STRESS_CONFIG: TwinStressConfig = {
  enabled: false,
  incomeDropPct: 15,
  expenseSurgePct: 15,
  unexpectedOneTimeExpense: 2000,
  unexpectedExpenseMonth: 6,
  interestRateIncreasePct: 2,
  temporaryIncomeLossMonths: 0,
  temporaryLossStartMonth: 3,
};

/**
 * Runs all alternatives under the configured combined stress scenario.
 */
export function runTwinStressTest(
  sim: TwinSimulation,
): AlternativeProjection[] {
  const forcedEnabled: TwinStressConfig = { ...sim.stress, enabled: true };
  return sim.alternatives.map((alt) =>
    projectAlternative(sim, alt, forcedEnabled),
  );
}
