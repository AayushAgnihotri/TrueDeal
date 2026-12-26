import React, { ComponentRef, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bookmark, Calculator, Check, Edit3, Share2 } from 'lucide-react-native';
import {
  BreakdownAccordion,
  BreakEvenTimeline,
  Button,
  Card,
  CompareBarChart,
  CostDonutChart,
  CostOfWaitingCard,
  DecisionBalance,
  DecisionIntelligencePanel,
  DecisionJournalCard,
  EmptyState,
  InsightCard,
  Pill,
  ResultHero,
  ScenarioBandCard,
  Screen,
  SectionHeader,
  ShareCard,
  SliderField,
} from '@/src/components';
import {
  analyzeDecisionRobustness,
  analyzeTopCostDriver,
  buildCumulativeCostSeries,
  buildJobTimeIntelligence,
  buildProductMarginIntelligence,
  calculateApplianceTco,
  calculateCarTco,
  calculateDeviceTco,
  calculateSubscriptionTco,
  compareDeviceProducts,
  compareJobs,
  compareRentVsBuy,
  compareSubscriptionPlans,
  evaluateBillOptimizer,
  evaluateCostScenarios,
  evaluateEducationRoi,
  evaluateRepairVsReplace,
  evaluateThreeWayBuyRentLease,
  formatMoney,
  rankInputSensitivity,
} from '@/src/engine';
import { en } from '@/src/i18n/en';
import { exportShareCardPng, shareSummaryText } from '@/src/services/share';
import { useHistoryStore } from '@/src/store/historyStore';
import { DraftCalculation, useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { TEMPLATES } from '@/src/templates';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

function useComputedResult(
  draft: DraftCalculation | null,
  sensitivityOverride: number | null,
  currency: string,
  locale: string,
) {
  return useMemo(() => {
    if (!draft) return null;
    const a = { ...draft.optionA };
    const b = draft.optionB ? { ...draft.optionB } : undefined;
    let timeRate = draft.valueOfTimePerHour ?? 0;

    if (sensitivityOverride !== null) {
      if (
        draft.templateId === 'device' ||
        draft.templateId === 'appliance' ||
        draft.templateId === 'car' ||
        draft.templateId === 'rent-vs-buy' ||
        draft.templateId === 'compare-product' ||
        draft.templateId === 'buy-rent-lease'
      ) {
        a.ownershipYears = sensitivityOverride;
        if (b) b.ownershipYears = sensitivityOverride;
      } else if (draft.templateId === 'subscription') {
        a.durationMonths = sensitivityOverride;
      } else if (draft.templateId === 'compare-subscription') {
        a.months = sensitivityOverride;
      } else if (draft.templateId === 'bill-optimizer') {
        a.contractMonths = sensitivityOverride;
      } else if (draft.templateId === 'education-roi') {
        a.evaluationYears = sensitivityOverride;
      } else if (draft.templateId === 'repair-vs-replace') {
        a.horizonMonths = sensitivityOverride;
      } else if (draft.templateId === 'job') {
        timeRate = sensitivityOverride;
      }
    }

    if (draft.templateId === 'device') {
      const res = calculateDeviceTco({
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
      });
      return {
        kind: 'truecost' as const,
        heroLabel: 'True Cost / month',
        heroValue: formatMoney(res.value.perMonth, currency, locale),
        stats: [
          {
            label: 'Total Cost',
            value: formatMoney(res.value.totalCost, currency, locale),
          },
          {
            label: 'Per Day',
            value: formatMoney(res.value.perDay, currency, locale),
          },
          ...(res.value.perUse !== null
            ? [
                {
                  label: 'Per Use',
                  value: formatMoney(res.value.perUse, currency, locale),
                },
              ]
            : []),
        ],
        donutSlices: res.breakdown
          .filter((item) => !item.isDeduction && item.amount > 0)
          .map((item) => ({
            label: item.label,
            value: item.amount,
            formattedValue: formatMoney(item.amount, currency, locale),
          })),
        centerLabel: 'Total',
        centerValue: formatMoney(res.value.totalCost, currency, locale),
        insightTitle: 'Ownership Insight',
        insightMessage: `Over ${a.ownershipYears ?? 3} years, resale recovers ${formatMoney(res.value.resaleValue, currency, locale)}, bringing your real cost to ${formatMoney(res.value.perMonth, currency, locale)}/month.`,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Ownership duration',
          value: a.ownershipYears ?? 3,
          min: 0.5,
          max: 10,
          step: 0.5,
          suffix: 'yrs',
        },
      };
    }

    if (draft.templateId === 'appliance') {
      const res = calculateApplianceTco({
        purchasePrice: a.purchasePrice ?? 0,
        installation: a.installation ?? 0,
        powerWatts: a.powerWatts ?? 0,
        hoursPerDay: a.hoursPerDay ?? 0,
        daysPerYear: a.daysPerYear ?? 365,
        tariffPerKWh: a.tariffPerKWh ?? 0,
        annualMaintenance: a.annualMaintenance ?? 0,
        expectedRepairs: a.expectedRepairs ?? 0,
        ownershipYears: a.ownershipYears ?? 5,
        resaleValue: a.resaleValue ?? 0,
        ratedKWhPerYear: a.ratedKWhPerYear ? a.ratedKWhPerYear : undefined,
      });
      return {
        kind: 'truecost' as const,
        heroLabel: 'True Cost / month',
        heroValue: formatMoney(res.value.perMonth, currency, locale),
        stats: [
          {
            label: 'Total Cost',
            value: formatMoney(res.value.totalCost, currency, locale),
          },
          {
            label: 'Energy Cost',
            value: formatMoney(res.value.energyCost, currency, locale),
          },
          {
            label: 'Per Hour',
            value: formatMoney(res.value.perHourOfUse, currency, locale),
          },
        ],
        donutSlices: res.breakdown
          .filter((item) => !item.isDeduction && item.amount > 0)
          .map((item) => ({
            label: item.label,
            value: item.amount,
            formattedValue: formatMoney(item.amount, currency, locale),
          })),
        centerLabel: 'Total',
        centerValue: formatMoney(res.value.totalCost, currency, locale),
        insightTitle: 'Energy Impact',
        insightMessage: `Electricity accounts for ${formatMoney(res.value.energyCost, currency, locale)} (${res.value.kWhPerYear} kWh/yr) over ${a.ownershipYears ?? 5} years.`,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Ownership duration',
          value: a.ownershipYears ?? 5,
          min: 1,
          max: 20,
          step: 1,
          suffix: 'yrs',
        },
      };
    }

    if (draft.templateId === 'car') {
      const res = calculateCarTco({
        purchasePrice: a.purchasePrice ?? 0,
        annualFuelCost: a.annualFuelCost ?? 0,
        annualInsurance: a.annualInsurance ?? 0,
        annualMaintenance: a.annualMaintenance ?? 0,
        annualTaxRegistration: a.annualTaxRegistration ?? 0,
        ownershipYears: a.ownershipYears ?? 5,
        resaleValue: a.resaleValue ?? 0,
        annualDistance: a.annualDistance ? a.annualDistance : undefined,
        downPaymentPct: a.downPaymentPct ?? 100,
        loanAprPct: a.loanAprPct ?? 0,
        loanYears: a.loanYears ?? 5,
        annualCostInflationPct: a.annualCostInflationPct ?? 0,
      });
      return {
        kind: 'truecost' as const,
        heroLabel: 'True Cost / month',
        heroValue: formatMoney(res.value.perMonth, currency, locale),
        stats: [
          {
            label: 'Total Cost',
            value: formatMoney(res.value.totalCost, currency, locale),
          },
          {
            label: 'Per Day',
            value: formatMoney(res.value.perDay, currency, locale),
          },
          ...(res.value.perDistanceUnit !== null
            ? [
                {
                  label: 'Per km / mi',
                  value: formatMoney(
                    res.value.perDistanceUnit,
                    currency,
                    locale,
                  ),
                },
              ]
            : []),
        ],
        donutSlices: res.breakdown
          .filter((item) => !item.isDeduction && item.amount > 0)
          .map((item) => ({
            label: item.label,
            value: item.amount,
            formattedValue: formatMoney(item.amount, currency, locale),
          })),
        centerLabel: 'Total',
        centerValue: formatMoney(res.value.totalCost, currency, locale),
        insightTitle: 'Vehicle Depreciation & Upkeep',
        insightMessage: `Over ${a.ownershipYears ?? 5} years, net vehicle ownership costs ${formatMoney(res.value.perMonth, currency, locale)}/month after ${formatMoney(res.value.resaleValue, currency, locale)} resale.`,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Ownership duration',
          value: a.ownershipYears ?? 5,
          min: 1,
          max: 15,
          step: 0.5,
          suffix: 'yrs',
        },
      };
    }

    if (draft.templateId === 'rent-vs-buy') {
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
          ? 'Rent Wins'
          : res.value.winner === 'b'
            ? 'Buy Wins'
            : 'Tie';
      return {
        kind: 'compare' as const,
        heroLabel: 'Net Cost Difference',
        heroValue: formatMoney(res.value.differenceTotal, currency, locale),
        winnerLabel,
        stats: [
          {
            label: 'Rent Total',
            value: formatMoney(res.value.rentTotalCost, currency, locale),
          },
          {
            label: 'Buy Net Cost',
            value: formatMoney(res.value.buyNetCost, currency, locale),
          },
          {
            label: 'Mortgage / mo',
            value: formatMoney(res.value.monthlyMortgage, currency, locale),
          },
        ],
        barA: {
          label: 'Rent',
          value: res.value.rentTotalCost,
          formatted: formatMoney(res.value.rentTotalCost, currency, locale),
        },
        barB: {
          label: 'Buy (Net)',
          value: res.value.buyNetCost,
          formatted: formatMoney(res.value.buyNetCost, currency, locale),
        },
        winner: res.value.winner,
        seriesA: res.value.rentSeries,
        seriesB: res.value.buySeries,
        crossoverMonth: res.value.breakEvenMonth,
        insightTitle: 'Rent vs Buy Verdict',
        insightMessage: res.value.headlineMessage,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Stay duration',
          value: a.ownershipYears ?? 7,
          min: 1,
          max: 30,
          step: 1,
          suffix: 'yrs',
        },
      };
    }

    if (draft.templateId === 'subscription') {
      const res = calculateSubscriptionTco({
        monthlyPrice: a.monthlyPrice ?? 0,
        durationMonths: Math.max(1, Math.round(a.durationMonths ?? 12)),
        annualIncreasePct: a.annualIncreasePct ?? 0,
        usesPerMonth: a.usesPerMonth ?? 0,
        monthsActuallyUsed:
          a.monthsActuallyUsed !== undefined
            ? Math.round(a.monthsActuallyUsed)
            : undefined,
      });
      return {
        kind: 'truecost' as const,
        heroLabel: 'Average / month',
        heroValue: formatMoney(res.value.averagePerMonth, currency, locale),
        stats: [
          {
            label: 'Total Spend',
            value: formatMoney(res.value.totalCost, currency, locale),
          },
          {
            label: 'Cost / Use',
            value: formatMoney(res.value.costPerUse, currency, locale),
          },
          {
            label: 'Wasted Spend',
            value: formatMoney(res.value.wastedSpend, currency, locale),
          },
        ],
        donutSlices: [
          {
            label: 'Active value',
            value: Math.max(0, res.value.totalCost - res.value.wastedSpend),
            formattedValue: formatMoney(
              Math.max(0, res.value.totalCost - res.value.wastedSpend),
              currency,
              locale,
            ),
          },
          ...(res.value.wastedSpend > 0
            ? [
                {
                  label: 'Unused months',
                  value: res.value.wastedSpend,
                  formattedValue: formatMoney(res.value.wastedSpend, currency, locale),
                },
              ]
            : []),
        ],
        centerLabel: 'Total',
        centerValue: formatMoney(res.value.totalCost, currency, locale),
        insightTitle: 'Usage Insight',
        insightMessage:
          res.value.wastedSpend > 0
            ? `Unused months cost you ${formatMoney(res.value.wastedSpend, currency, locale)}. Effective cost per use is ${formatMoney(res.value.effectiveCostPerUse, currency, locale)}.`
            : `At ${a.usesPerMonth ?? 0} uses/month, each session costs ${formatMoney(res.value.costPerUse, currency, locale)}.`,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Commitment duration',
          value: Math.round(a.durationMonths ?? 24),
          min: 1,
          max: 60,
          step: 1,
          suffix: 'mo',
        },
      };
    }

    if (draft.templateId === 'compare-subscription') {
      const months = Math.max(1, Math.round(a.months ?? 12));
      const res = compareSubscriptionPlans({
        monthlyPrice: a.monthlyPrice ?? 0,
        annualPrice: a.annualPrice ?? 0,
        months,
      });
      const winner: 'a' | 'b' | 'tie' =
        res.value.status === 'monthly_cheaper'
          ? 'a'
          : res.value.status === 'annual_cheaper'
            ? 'b'
            : 'tie';
      return {
        kind: 'compare' as const,
        heroLabel: 'Total Difference',
        heroValue: formatMoney(Math.abs(res.value.savingWithAnnual), currency, locale),
        winnerLabel:
          winner === 'b' ? 'Annual Wins' : winner === 'a' ? 'Monthly Wins' : 'Tie',
        stats: [
          {
            label: 'Monthly Plan',
            value: formatMoney(res.value.monthlyPlanTotal, currency, locale),
          },
          {
            label: 'Annual Plan',
            value: formatMoney(res.value.annualPlanTotal, currency, locale),
          },
          {
            label: 'Break-even',
            value:
              res.value.breakEvenMonths !== null
                ? `${res.value.breakEvenMonths} mo`
                : '—',
          },
        ],
        barA: {
          label: 'Monthly Plan',
          value: res.value.monthlyPlanTotal,
          formatted: formatMoney(res.value.monthlyPlanTotal, currency, locale),
        },
        barB: {
          label: 'Annual Plan',
          value: res.value.annualPlanTotal,
          formatted: formatMoney(res.value.annualPlanTotal, currency, locale),
        },
        winner,
        seriesA: buildCumulativeCostSeries(0, a.monthlyPrice ?? 0, months, 0),
        seriesB: buildCumulativeCostSeries(
          a.annualPrice ?? 0,
          0,
          months,
          0,
        ),
        crossoverMonth: res.value.breakEvenMonths,
        insightTitle: 'Plan Flip Point',
        insightMessage: res.value.message,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Expected duration',
          value: months,
          min: 1,
          max: 36,
          step: 1,
          suffix: 'mo',
        },
      };
    }

    if (draft.templateId === 'bill-optimizer') {
      const months = Math.max(1, Math.round(a.contractMonths ?? 24));
      const res = evaluateBillOptimizer({
        currentMonthlyBill: a.currentMonthlyBill ?? 0,
        newMonthlyBill: a.newMonthlyBill ?? 0,
        switchingFee: a.switchingFee ?? 0,
        earlyTerminationFee: a.earlyTerminationFee ?? 0,
        contractMonths: months,
        annualRateIncreasePct: a.annualRateIncreasePct ?? 0,
      });
      return {
        kind: 'truecost' as const,
        heroLabel: res.value.worthSwitching
          ? 'Net Savings'
          : 'Net Extra Cost',
        heroValue: formatMoney(
          Math.abs(res.value.netSavings),
          currency,
          locale,
        ),
        stats: [
          {
            label: 'Monthly Savings',
            value: formatMoney(res.value.monthlySavings, currency, locale),
          },
          {
            label: 'Break-even',
            value:
              res.value.breakEvenMonths !== null
                ? `${res.value.breakEvenMonths} mo`
                : 'Never',
          },
          {
            label: 'Optimized Total',
            value: formatMoney(res.value.optimizedTotal, currency, locale),
          },
        ],
        donutSlices: res.breakdown
          .filter((item) => !item.isDeduction && item.amount > 0)
          .map((item) => ({
            label: item.label,
            value: item.amount,
            formattedValue: formatMoney(item.amount, currency, locale),
          })),
        centerLabel: 'New Total',
        centerValue: formatMoney(res.value.optimizedTotal, currency, locale),
        insightTitle: 'Switch Analysis',
        insightMessage: res.value.headlineMessage,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Evaluation horizon',
          value: months,
          min: 3,
          max: 60,
          step: 3,
          suffix: 'mo',
        },
      };
    }

    if (draft.templateId === 'education-roi') {
      const years = Math.max(1, Math.round(a.evaluationYears ?? 5));
      const res = evaluateEducationRoi({
        tuitionAndFees: a.tuitionAndFees ?? 0,
        booksAndSupplies: a.booksAndSupplies ?? 0,
        programMonths: a.programMonths ?? 6,
        foregoneMonthlyIncome: a.foregoneMonthlyIncome ?? 0,
        expectedMonthlySalaryIncrease:
          a.expectedMonthlySalaryIncrease ?? 0,
        evaluationYears: years,
        annualRaisePct: a.annualRaisePct ?? 3,
      });
      return {
        kind: 'truecost' as const,
        heroLabel: 'Net Education ROI',
        heroValue: formatMoney(res.value.netRoiAmount, currency, locale),
        stats: [
          {
            label: 'ROI %',
            value:
              res.value.roiPercent !== null ? `${res.value.roiPercent}%` : '—',
          },
          {
            label: 'Payback',
            value:
              res.value.paybackMonths !== null
                ? `${res.value.paybackMonths} mo`
                : 'Never',
          },
          {
            label: 'Total Invested',
            value: formatMoney(res.value.totalInvestment, currency, locale),
          },
        ],
        donutSlices: res.breakdown
          .filter((item) => !item.isDeduction && item.amount > 0)
          .map((item) => ({
            label: item.label,
            value: item.amount,
            formattedValue: formatMoney(item.amount, currency, locale),
          })),
        centerLabel: 'Invested',
        centerValue: formatMoney(res.value.totalInvestment, currency, locale),
        insightTitle: 'Payback & Return',
        insightMessage: res.value.headlineMessage,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Evaluation horizon',
          value: years,
          min: 1,
          max: 20,
          step: 1,
          suffix: 'yrs',
        },
      };
    }

    if (draft.templateId === 'repair-vs-replace') {
      const horizon = Math.max(1, Math.round(a.horizonMonths ?? 24));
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
        horizonMonths: horizon,
      });
      const winner: 'a' | 'b' | 'tie' =
        res.value.winner === 'repair'
          ? 'a'
          : res.value.winner === 'replace'
            ? 'b'
            : 'tie';
      return {
        kind: 'compare' as const,
        heroLabel:
          winner === 'a'
            ? 'Repair Wins'
            : winner === 'b'
              ? 'Replace Wins'
              : 'Tie',
        heroValue: formatMoney(res.value.savings, currency, locale),
        stats: [
          {
            label: 'Repair Total',
            value: formatMoney(res.value.repairTotalCost, currency, locale),
          },
          {
            label: 'Replace Total',
            value: formatMoney(res.value.replaceTotalCost, currency, locale),
          },
          {
            label: 'Break-even',
            value:
              res.value.breakEvenMonths !== null
                ? `${res.value.breakEvenMonths} mo`
                : '—',
          },
        ],
        barA: {
          label: 'Repair',
          value: res.value.repairTotalCost,
          formatted: formatMoney(res.value.repairTotalCost, currency, locale),
        },
        barB: {
          label: 'Replace',
          value: res.value.replaceTotalCost,
          formatted: formatMoney(res.value.replaceTotalCost, currency, locale),
        },
        winner,
        seriesA: buildCumulativeCostSeries(
          a.repairCost ?? 0,
          a.monthlyUpkeepCurrent ?? 0,
          horizon,
          0,
        ),
        seriesB: buildCumulativeCostSeries(
          Math.max(0, (a.newItemPrice ?? 0) - (a.currentItemResaleNow ?? 0)),
          a.newItemMonthlyUpkeep ?? 0,
          horizon,
          a.newItemResaleAtEnd ?? 0,
        ),
        crossoverMonth: res.value.breakEvenMonths,
        insightTitle: 'Repair vs Replace',
        insightMessage: res.value.headlineMessage,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Comparison horizon',
          value: horizon,
          min: 6,
          max: 60,
          step: 6,
          suffix: 'mo',
        },
      };
    }

    if (draft.templateId === 'buy-rent-lease') {
      const years = a.ownershipYears ?? 3;
      const months = Math.max(1, Math.round(years * 12));
      const res = evaluateThreeWayBuyRentLease({
        ownershipYears: years,
        buyPrice: a.buyPrice ?? 0,
        buyMonthlyUpkeep: a.buyMonthlyUpkeep ?? 0,
        buyResaleValue: a.buyResaleValue ?? 0,
        rentDeposit: a.rentDeposit ?? 0,
        rentMonthlyFee: a.rentMonthlyFee ?? 0,
        leaseDownPayment: a.leaseDownPayment ?? 0,
        leaseMonthlyPayment: a.leaseMonthlyPayment ?? 0,
        leaseEndFee: a.leaseEndFee ?? 0,
      });
      const first = res.value.ranked[0];
      const second = res.value.ranked[1];
      const third = res.value.ranked[2];
      const winner: 'a' | 'b' | 'tie' =
        res.value.winner === 'a' ? 'a' : res.value.winner === 'b' ? 'b' : 'tie';
      return {
        kind: 'compare' as const,
        heroLabel: `#1: ${res.value.winnerName}`,
        heroValue: formatMoney(first.totalCost, currency, locale),
        stats: [
          {
            label: `#1 ${first.name}`,
            value: formatMoney(first.totalCost, currency, locale),
          },
          {
            label: `#2 ${second.name}`,
            value: formatMoney(second.totalCost, currency, locale),
          },
          {
            label: `#3 ${third.name}`,
            value: formatMoney(third.totalCost, currency, locale),
          },
        ],
        barA: {
          label: first.name,
          value: first.totalCost,
          formatted: formatMoney(first.totalCost, currency, locale),
        },
        barB: {
          label: second.name,
          value: second.totalCost,
          formatted: formatMoney(second.totalCost, currency, locale),
        },
        winner,
        seriesA: buildCumulativeCostSeries(
          a.buyPrice ?? 0,
          a.buyMonthlyUpkeep ?? 0,
          months,
          a.buyResaleValue ?? 0,
        ),
        seriesB: buildCumulativeCostSeries(
          0,
          a.rentMonthlyFee ?? 0,
          months,
          0,
        ),
        crossoverMonth: null,
        insightTitle: '3-Way Ranking',
        insightMessage: res.value.headlineMessage,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Horizon',
          value: years,
          min: 1,
          max: 15,
          step: 1,
          suffix: 'yrs',
        },
      };
    }

    if (draft.templateId === 'job') {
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
          monthlySalary: b?.monthlySalary ?? 0,
          monthlyBenefitsValue: b?.monthlyBenefitsValue ?? 0,
          commuteCostPerMonth: b?.commuteCostPerMonth ?? 0,
          workHoursPerDay: b?.workHoursPerDay ?? 8,
          commuteHoursPerDay: b?.commuteHoursPerDay ?? 0,
          workDaysPerMonth: b?.workDaysPerMonth ?? 22,
          otherMonthlyCosts: b?.otherMonthlyCosts ?? 0,
        },
        timeRate,
      );
      const winner = res.value.winnerByTimeValue;
      const winnerLabel =
        winner === 'a'
          ? `${draft.optionAName} Wins`
          : winner === 'b'
            ? `${draft.optionBName} Wins`
            : 'Tie';
      return {
        kind: 'compare' as const,
        heroLabel: `Net Value @ ${formatMoney(timeRate, currency, locale)}/hr`,
        heroValue: formatMoney(
          winner === 'b'
            ? res.value.jobB.netValueAtRate
            : res.value.jobA.netValueAtRate,
          currency,
          locale,
        ),
        winnerLabel,
        stats: [
          {
            label: `${draft.optionAName} Net`,
            value: formatMoney(res.value.jobA.netMonthly, currency, locale),
          },
          {
            label: `${draft.optionBName} Net`,
            value: formatMoney(res.value.jobB.netMonthly, currency, locale),
          },
          {
            label: `${draft.optionAName} Hourly`,
            value: formatMoney(res.value.jobA.effectiveHourly, currency, locale),
          },
          {
            label: `${draft.optionBName} Hourly`,
            value: formatMoney(res.value.jobB.effectiveHourly, currency, locale),
          },
        ],
        barA: {
          label: `${draft.optionAName} (${res.value.jobA.committedHours} hrs)`,
          value: res.value.jobA.netMonthly,
          formatted: formatMoney(res.value.jobA.netMonthly, currency, locale),
        },
        barB: {
          label: `${draft.optionBName} (${res.value.jobB.committedHours} hrs)`,
          value: res.value.jobB.netMonthly,
          formatted: formatMoney(res.value.jobB.netMonthly, currency, locale),
        },
        winner,
        seriesA: null,
        seriesB: null,
        crossoverMonth: null,
        insightTitle: 'Value-of-Time Threshold',
        insightMessage: res.value.headlineMessage,
        breakdown: res.breakdown,
        sensitivity: {
          label: 'Your value of 1 free hour',
          value: timeRate,
          min: 0,
          max: currency === 'INR' ? 2000 : 200,
          step: currency === 'INR' ? 25 : 5,
          suffix: '/hr',
        },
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
      },
      {
        purchasePrice: b?.purchasePrice ?? 0,
        accessories: b?.accessories ?? 0,
        setupOneTime: b?.setupOneTime ?? 0,
        extendedWarranty: b?.extendedWarranty ?? 0,
        monthlyRecurring: b?.monthlyRecurring ?? 0,
        expectedRepairs: b?.expectedRepairs ?? 0,
        ownershipYears: a.ownershipYears ?? 3,
        resaleValue: b?.resaleValue ?? 0,
      },
    );
    const winnerLabel =
      res.value.winner === 'a'
        ? `${draft.optionAName} Wins`
        : res.value.winner === 'b'
          ? `${draft.optionBName} Wins`
          : 'Tie';
    return {
      kind: 'compare' as const,
      heroLabel: 'Total Savings',
      heroValue: formatMoney(res.value.differenceTotal, currency, locale),
      winnerLabel,
      stats: [
        {
          label: `${draft.optionAName} Total`,
          value: formatMoney(res.value.optionA.totalCost, currency, locale),
        },
        {
          label: `${draft.optionBName} Total`,
          value: formatMoney(res.value.optionB.totalCost, currency, locale),
        },
        {
          label: 'Per Month Diff',
          value: formatMoney(res.value.differencePerMonth, currency, locale),
        },
      ],
      barA: {
        label: draft.optionAName,
        value: res.value.optionA.totalCost,
        formatted: formatMoney(res.value.optionA.totalCost, currency, locale),
      },
      barB: {
        label: draft.optionBName,
        value: res.value.optionB.totalCost,
        formatted: formatMoney(res.value.optionB.totalCost, currency, locale),
      },
      winner: res.value.winner,
      seriesA: buildCumulativeCostSeries(
        res.value.optionA.upfrontCost,
        res.value.optionA.runningPerMonth,
        res.value.optionA.months,
        res.value.optionA.resaleValue,
      ),
      seriesB: buildCumulativeCostSeries(
        res.value.optionB.upfrontCost,
        res.value.optionB.runningPerMonth,
        res.value.optionB.months,
        res.value.optionB.resaleValue,
      ),
      crossoverMonth: res.value.breakEvenMonths,
      insightTitle: 'Break-even Point',
      insightMessage: res.value.breakEvenMessage,
      breakdown: res.breakdown,
      sensitivity: {
        label: 'Ownership duration',
        value: a.ownershipYears ?? 3,
        min: 0.5,
        max: 10,
        step: 0.5,
        suffix: 'yrs',
      },
    };
  }, [draft, sensitivityOverride, currency, locale]);
}

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const { currency, locale } = useSettingsStore();
  const { activeDraft } = useInputsStore();
  const {
    items: historyItems,
    hydrated: historyHydrated,
    saveDraftToHistory,
    updateFollowUp,
  } = useHistoryStore();

  const [sensitivityOverride, setSensitivityOverride] = useState<number | null>(
    null,
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const shareCardRef = useRef<ComponentRef<typeof View> | null>(null);

  const routeId = Array.isArray(id) ? id[0] : id;
  const isDraft = routeId === 'draft';
  const savedHistoryItem = useMemo(
    () =>
      isDraft
        ? undefined
        : historyItems.find((item) => item.id === routeId),
    [isDraft, historyItems, routeId],
  );

  const resolvedSourceDraft = useMemo<DraftCalculation | null>(() => {
    if (isDraft) {
      return activeDraft;
    }
    if (!savedHistoryItem) {
      return null;
    }
    return {
      templateId: savedHistoryItem.templateId,
      optionAName: savedHistoryItem.optionAName,
      optionBName: savedHistoryItem.optionBName,
      optionA: savedHistoryItem.inputs.a,
      optionB: savedHistoryItem.inputs.b,
      valueOfTimePerHour: savedHistoryItem.inputs.valueOfTimePerHour,
    };
  }, [isDraft, activeDraft, savedHistoryItem]);

  const computed = useComputedResult(
    resolvedSourceDraft,
    sensitivityOverride,
    currency,
    locale,
  );

  if (!isDraft && !historyHydrated) {
    return (
      <Screen>
        <EmptyState
          icon={<Calculator size={24} color={colors.textMuted} />}
          title="Loading calculation..."
          body="Restoring your saved decision from device storage."
        />
      </Screen>
    );
  }

  if (!resolvedSourceDraft || !computed) {
    return (
      <Screen>
        <EmptyState
          icon={<Calculator size={24} color={colors.textMuted} />}
          title="No active calculation"
          body="Start a TrueCost or BetterDeal template to view your detailed breakdown."
          actionLabel={en.notFound.goHome}
          onAction={() => router.replace('/app' as never)}
        />
      </Screen>
    );
  }

  const templateTitle =
    TEMPLATES[resolvedSourceDraft.templateId]?.title ?? 'Result';
  const templateDef = TEMPLATES[resolvedSourceDraft.templateId];

  let scenarioRange = null;
  let sensitivityRank: ReturnType<typeof rankInputSensitivity> = [];
  let robustness = null;

  if (resolvedSourceDraft.templateId === 'device' && templateDef) {
    const base = { ...resolvedSourceDraft.optionA };
    if (sensitivityOverride !== null) base.ownershipYears = sensitivityOverride;
    const evalDevice = (inp: Record<string, number>) =>
      calculateDeviceTco({
        purchasePrice: inp.purchasePrice ?? 0,
        accessories: inp.accessories ?? 0,
        setupOneTime: inp.setupOneTime ?? 0,
        extendedWarranty: inp.extendedWarranty ?? 0,
        monthlyRecurring: inp.monthlyRecurring ?? 0,
        expectedRepairs: inp.expectedRepairs ?? 0,
        ownershipYears: inp.ownershipYears ?? 3,
        resaleValue: inp.resaleValue ?? 0,
      }).value.totalCost;
    scenarioRange = evaluateCostScenarios(base, evalDevice);
    sensitivityRank = rankInputSensitivity(base, templateDef.fields, evalDevice);
  } else if (resolvedSourceDraft.templateId === 'car' && templateDef) {
    const base = { ...resolvedSourceDraft.optionA };
    if (sensitivityOverride !== null) base.ownershipYears = sensitivityOverride;
    const evalCar = (inp: Record<string, number>) =>
      calculateCarTco({
        purchasePrice: inp.purchasePrice ?? 0,
        annualFuelCost: inp.annualFuelCost ?? 0,
        annualInsurance: inp.annualInsurance ?? 0,
        annualMaintenance: inp.annualMaintenance ?? 0,
        annualTaxRegistration: inp.annualTaxRegistration ?? 0,
        ownershipYears: inp.ownershipYears ?? 5,
        resaleValue: inp.resaleValue ?? 0,
      }).value.totalCost;
    scenarioRange = evaluateCostScenarios(base, evalCar);
    sensitivityRank = rankInputSensitivity(base, templateDef.fields, evalCar);
  } else if (computed.kind === 'compare') {
    const margin = Math.abs(computed.barA.value - computed.barB.value);
    const maxBase = Math.max(computed.barA.value, computed.barB.value, 1);
    robustness = analyzeDecisionRobustness(margin, maxBase);
  }

  const topDriver = analyzeTopCostDriver(computed.breakdown, currency, locale);
  const intelligenceInsights: string[] = [];
  let opportunityPrincipal = 0;
  let opportunityYears = 3;
  let opportunityLabel = 'Total cost';

  if (resolvedSourceDraft.templateId === 'job' && computed.kind === 'compare') {
    const aHrs =
      ((resolvedSourceDraft.optionA.workHoursPerDay ?? 8) +
        (resolvedSourceDraft.optionA.commuteHoursPerDay ?? 0)) *
      (resolvedSourceDraft.optionA.workDaysPerMonth ?? 22);
    const bHrs =
      ((resolvedSourceDraft.optionB?.workHoursPerDay ?? 8) +
        (resolvedSourceDraft.optionB?.commuteHoursPerDay ?? 0)) *
      (resolvedSourceDraft.optionB?.workDaysPerMonth ?? 22);
    intelligenceInsights.push(...buildJobTimeIntelligence(aHrs, bHrs));
    opportunityPrincipal = Math.abs(
      computed.barA.value - computed.barB.value,
    ) * 12;
    opportunityYears = 3;
    opportunityLabel = 'Annual pay difference';
  } else if (
    resolvedSourceDraft.templateId === 'compare-product' &&
    computed.kind === 'compare'
  ) {
    const yrs =
      sensitivityOverride ?? resolvedSourceDraft.optionA.ownershipYears ?? 3;
    intelligenceInsights.push(
      ...buildProductMarginIntelligence(
        computed.barA.value,
        computed.barB.value,
        Math.round(yrs * 12),
        resolvedSourceDraft.optionAName,
        resolvedSourceDraft.optionBName,
        currency,
        locale,
      ),
    );
    opportunityPrincipal = Math.abs(computed.barA.value - computed.barB.value);
    opportunityYears = yrs;
    opportunityLabel = 'Net savings';
  } else if (computed.kind === 'truecost') {
    const totalItem = computed.breakdown.reduce(
      (sum, b) => sum + (b.isDeduction ? -b.amount : b.amount),
      0,
    );
    opportunityPrincipal = Math.max(0, totalItem);
    opportunityYears =
      resolvedSourceDraft.templateId === 'subscription'
        ? Math.max(
            0.5,
            (sensitivityOverride ??
              resolvedSourceDraft.optionA.durationMonths ??
              12) / 12,
          )
        : sensitivityOverride ?? resolvedSourceDraft.optionA.ownershipYears ?? 3;
  }

  const buildDraftWithSensitivity = (): DraftCalculation => {
    if (sensitivityOverride === null) {
      return resolvedSourceDraft;
    }
    const nextA = { ...resolvedSourceDraft.optionA };
    const nextB = resolvedSourceDraft.optionB
      ? { ...resolvedSourceDraft.optionB }
      : undefined;
    let nextTime = resolvedSourceDraft.valueOfTimePerHour;

    if (
      resolvedSourceDraft.templateId === 'device' ||
      resolvedSourceDraft.templateId === 'appliance' ||
      resolvedSourceDraft.templateId === 'car' ||
      resolvedSourceDraft.templateId === 'rent-vs-buy' ||
      resolvedSourceDraft.templateId === 'compare-product'
    ) {
      nextA.ownershipYears = sensitivityOverride;
      if (nextB) nextB.ownershipYears = sensitivityOverride;
    } else if (resolvedSourceDraft.templateId === 'subscription') {
      nextA.durationMonths = sensitivityOverride;
    } else if (resolvedSourceDraft.templateId === 'compare-subscription') {
      nextA.months = sensitivityOverride;
    } else if (resolvedSourceDraft.templateId === 'job') {
      nextTime = sensitivityOverride;
    }

    return {
      ...resolvedSourceDraft,
      optionA: nextA,
      optionB: nextB,
      valueOfTimePerHour: nextTime,
    };
  };

  return (
    <Screen>
      <SectionHeader
        title={templateTitle}
        subtitle={isDraft ? 'Live draft calculation' : `Saved · ${id}`}
      />

      <View style={styles.stack}>
        <ResultHero
          heroLabel={computed.heroLabel}
          heroValue={computed.heroValue}
          winnerLabel={
            computed.kind === 'compare' ? computed.winnerLabel : undefined
          }
          stats={computed.stats}
        />

        <InsightCard
          title={computed.insightTitle}
          message={computed.insightMessage}
        />

        <DecisionIntelligencePanel
          topDriver={computed.kind === 'truecost' ? topDriver : null}
          secondaryInsights={intelligenceInsights}
          opportunityPrincipal={opportunityPrincipal}
          opportunityYears={opportunityYears}
          opportunityLabel={opportunityLabel}
          currency={currency}
          locale={locale}
        />

        <ScenarioBandCard
          scenarios={scenarioRange}
          robustness={robustness}
          sensitivityRank={sensitivityRank}
          currency={currency}
          locale={locale}
        />

        {computed.kind === 'compare' &&
        resolvedSourceDraft.templateId !== 'job' ? (
          <CostOfWaitingCard
            upfrontCost={resolvedSourceDraft.optionA.purchasePrice ?? resolvedSourceDraft.optionA.homePrice ?? 0}
            monthlySavingsIfActNow={
              Math.abs(computed.barA.value - computed.barB.value) /
              Math.max(
                1,
                Math.round(
                  (sensitivityOverride ??
                    resolvedSourceDraft.optionA.ownershipYears ??
                    3) * 12,
                ),
              )
            }
            currency={currency}
            locale={locale}
          />
        ) : null}

        {computed.kind === 'compare' ? (
          <DecisionBalance
            labelA={computed.barA.label}
            valueA={computed.barA.formatted}
            labelB={computed.barB.label}
            valueB={computed.barB.formatted}
            winner={computed.winner}
            thresholdText={computed.insightMessage}
          />
        ) : null}

        <Card style={styles.chartCard}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {computed.kind === 'truecost'
              ? 'Cost Composition'
              : 'Side-by-Side Comparison'}
          </Text>
          {computed.kind === 'truecost' ? (
            <CostDonutChart
              slices={computed.donutSlices}
              centerLabel={computed.centerLabel}
              centerValue={computed.centerValue}
            />
          ) : (
            <CompareBarChart
              labelA={computed.barA.label}
              valueA={computed.barA.value}
              formattedA={computed.barA.formatted}
              labelB={computed.barB.label}
              valueB={computed.barB.value}
              formattedB={computed.barB.formatted}
              winner={computed.winner}
            />
          )}
        </Card>

        {computed.kind === 'compare' &&
        computed.seriesA &&
        computed.seriesB ? (
          <BreakEvenTimeline
            labelA={resolvedSourceDraft.optionAName}
            labelB={resolvedSourceDraft.optionBName}
            seriesA={computed.seriesA}
            seriesB={computed.seriesB}
            crossoverMonth={computed.crossoverMonth}
            currency={currency}
            locale={locale}
          />
        ) : null}

        <Card style={styles.chartCard}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Sensitivity Check
          </Text>
          <SliderField
            label={computed.sensitivity.label}
            value={computed.sensitivity.value}
            onChangeValue={setSensitivityOverride}
            min={computed.sensitivity.min}
            max={computed.sensitivity.max}
            step={computed.sensitivity.step}
            suffix={computed.sensitivity.suffix}
          />
        </Card>

        <BreakdownAccordion
          items={computed.breakdown}
          currency={currency}
          locale={locale}
        />

        {savedHistoryItem ? (
          <DecisionJournalCard
            initialFollowUp={savedHistoryItem.followUp}
            currency={currency}
            onSaveFollowUp={(next) => updateFollowUp(savedHistoryItem.id, next)}
          />
        ) : null}

        <Text
          style={[
            styles.disclaimer,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {en.app.disclaimer}
        </Text>

        <View style={styles.actionsRow}>
          <Button
            label={en.result.edit}
            variant="secondary"
            onPress={() => router.back()}
            icon={<Edit3 size={16} color={colors.text} />}
          />
          <Button
            label={savedNotice ? 'Saved' : en.result.save}
            variant="secondary"
            onPress={() => {
              const draftToSave = buildDraftWithSensitivity();
              saveDraftToHistory(draftToSave, templateTitle, {
                headlineLabel: computed.heroLabel,
                headlineValue: computed.heroValue,
                winner:
                  computed.kind === 'compare' ? computed.winner : undefined,
              });
              setSavedNotice(true);
            }}
            icon={
              savedNotice ? (
                <Check size={16} color={colors.success} />
              ) : (
                <Bookmark size={16} color={colors.text} />
              )
            }
          />
          <Button
            label={en.result.share}
            onPress={() => {
              setShareFeedback('');
              setShareOpen(true);
            }}
            icon={<Share2 size={16} color={colors.onPrimary} />}
          />
        </View>

        {savedNotice ? (
          <Pill label="Saved to History on this device" tone="success" />
        ) : null}
      </View>

      <Modal
        visible={shareOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setShareOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.shareModalCard}>
            <View ref={shareCardRef} collapsable={false}>
              <ShareCard
                title={templateTitle}
                headlineLabel={computed.heroLabel}
                headlineValue={computed.heroValue}
                insight={computed.insightMessage}
                winnerLabel={
                  computed.kind === 'compare' ? computed.winnerLabel : undefined
                }
              />
            </View>
            {shareFeedback ? (
              <Pill label={shareFeedback} tone="primary" />
            ) : null}
            <View style={styles.actionsRow}>
              <Button
                label="Download / Share PNG"
                onPress={async () => {
                  const res = await exportShareCardPng(
                    {
                      title: templateTitle,
                      headlineLabel: computed.heroLabel,
                      headlineValue: computed.heroValue,
                      insight: computed.insightMessage,
                      winnerLabel:
                        computed.kind === 'compare'
                          ? computed.winnerLabel
                          : undefined,
                    },
                    shareCardRef,
                  );
                  setShareFeedback(
                    res === 'downloaded'
                      ? 'PNG downloaded!'
                      : res === 'shared'
                        ? 'PNG shared!'
                        : 'PNG export failed.',
                  );
                }}
              />
              <Button
                label="Copy Text"
                variant="secondary"
                onPress={async () => {
                  const res = await shareSummaryText({
                    title: templateTitle,
                    headlineLabel: computed.heroLabel,
                    headlineValue: computed.heroValue,
                    insight: computed.insightMessage,
                    winnerLabel:
                      computed.kind === 'compare'
                        ? computed.winnerLabel
                        : undefined,
                  });
                  setShareFeedback(
                    res === 'copied'
                      ? 'Copied to clipboard!'
                      : res === 'shared'
                        ? 'Shared!'
                        : 'Copy failed; try selecting text.',
                  );
                }}
              />
              <Button
                label={en.common.cancel}
                variant="ghost"
                onPress={() => setShareOpen(false)}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing[4],
  },
  chartCard: {
    gap: spacing[3],
  },
  cardTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  disclaimer: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
  },
  shareModalCard: {
    width: '100%',
    maxWidth: 400,
    gap: spacing[3],
  },
});
