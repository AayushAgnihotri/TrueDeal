import {
  BreakdownItem,
  EngineResult,
  JobCompareMetrics,
  JobMetrics,
  JobOfferInput,
  JobThresholdStatus,
} from './types';
import { jobOfferSchema, round2, safeDivide } from './validate';

function computeSingleJob(
  rawInput: JobOfferInput,
  valueOfTimePerHour: number,
  warnings: string[],
  label: string,
): JobMetrics {
  const input = jobOfferSchema.parse(rawInput);
  const netMonthly = round2(
    input.monthlySalary +
      input.monthlyBenefitsValue -
      input.commuteCostPerMonth -
      input.otherMonthlyCosts,
  );
  if (netMonthly < 0) {
    warnings.push(`${label} has negative net monthly income after costs.`);
  }

  const committedHours = round2(
    (input.workHoursPerDay + input.commuteHoursPerDay) * input.workDaysPerMonth,
  );
  const effectiveHourly = safeDivide(
    netMonthly,
    committedHours,
    warnings,
    `${label} committed hours must be greater than zero for hourly rate.`,
  );
  const netValueAtRate = round2(
    netMonthly - valueOfTimePerHour * committedHours,
  );

  return {
    netMonthly,
    committedHours,
    effectiveHourly,
    netValueAtRate,
  };
}

export function compareJobs(
  inputA: JobOfferInput,
  inputB: JobOfferInput,
  valueOfTimePerHour = 0,
): EngineResult<JobCompareMetrics> {
  const warnings: string[] = [];
  const safeRate =
    Number.isFinite(valueOfTimePerHour) && valueOfTimePerHour >= 0
      ? valueOfTimePerHour
      : 0;

  const jobA = computeSingleJob(inputA, safeRate, warnings, 'Job A');
  const jobB = computeSingleJob(inputB, safeRate, warnings, 'Job B');

  let winnerByTimeValue: 'a' | 'b' | 'tie' = 'tie';
  if (jobA.netValueAtRate > jobB.netValueAtRate) {
    winnerByTimeValue = 'a';
  } else if (jobB.netValueAtRate > jobA.netValueAtRate) {
    winnerByTimeValue = 'b';
  }

  let winnerByHourly: 'a' | 'b' | 'tie' = 'tie';
  if (jobA.effectiveHourly !== null && jobB.effectiveHourly !== null) {
    if (jobA.effectiveHourly > jobB.effectiveHourly) {
      winnerByHourly = 'a';
    } else if (jobB.effectiveHourly > jobA.effectiveHourly) {
      winnerByHourly = 'b';
    }
  }

  let thresholdStatus: JobThresholdStatus = 'equal';
  let valueOfTimeThreshold: number | null = null;
  let headlineMessage = 'Both jobs offer equal net pay and committed hours.';

  const hoursDiff = jobA.committedHours - jobB.committedHours;
  const netDiff = jobA.netMonthly - jobB.netMonthly;

  if (hoursDiff === 0) {
    if (netDiff > 0) {
      thresholdStatus = 'a_dominates';
      headlineMessage = 'Job A pays more for the exact same committed hours.';
    } else if (netDiff < 0) {
      thresholdStatus = 'b_dominates';
      headlineMessage = 'Job B pays more for the exact same committed hours.';
    }
  } else if (netDiff * hoursDiff > 0) {
    thresholdStatus = 'threshold';
    valueOfTimeThreshold = round2(netDiff / hoursDiff);
    const fewerHoursJob = hoursDiff > 0 ? 'Job B' : 'Job A';
    headlineMessage = `If your time is worth more than ${valueOfTimeThreshold} per hour, ${fewerHoursJob} is the better deal.`;
  } else if (netDiff >= 0 && hoursDiff <= 0) {
    thresholdStatus = 'a_dominates';
    headlineMessage =
      'Job A pays at least as much with fewer or equal committed hours.';
  } else {
    thresholdStatus = 'b_dominates';
    headlineMessage =
      'Job B pays at least as much with fewer or equal committed hours.';
  }

  const breakdown: BreakdownItem[] = [
    { label: 'Job A net monthly', amount: jobA.netMonthly },
    { label: 'Job B net monthly', amount: jobB.netMonthly },
    {
      label: 'Job A committed hours/mo',
      amount: jobA.committedHours,
      unit: 'hours',
    },
    {
      label: 'Job B committed hours/mo',
      amount: jobB.committedHours,
      unit: 'hours',
    },
  ];

  return {
    value: {
      jobA,
      jobB,
      valueOfTimePerHour: round2(safeRate),
      winnerByTimeValue,
      winnerByHourly,
      thresholdStatus,
      valueOfTimeThreshold,
      headlineMessage,
    },
    breakdown,
    warnings,
  };
}
