import { TemplateId } from '@/src/store/inputsStore';
import { formatMoney } from './format';
import { round2 } from './validate';

export type DiscoveryCategory =
  | 'device'
  | 'appliance'
  | 'car'
  | 'subscription';

export type UpkeepIntensity = 'low' | 'medium' | 'high';

export interface ScanDecisionInput {
  category: DiscoveryCategory;
  headlinePrice: number;
  years: number;
  upkeep: UpkeepIntensity;
  currency: string;
  locale: string;
}

export interface ScanDecisionResult {
  recommendedTemplate: TemplateId;
  estimatedTotalCost: number;
  estimatedMonthlyCost: number;
  hiddenCostPct: number;
  hiddenRisks: string[];
  prefillValues: Record<string, number>;
  verdict: string;
}

const UPKEEP_MULTIPLIER: Record<
  DiscoveryCategory,
  Record<UpkeepIntensity, { runningPct: number; resalePct: number }>
> = {
  device: {
    low: { runningPct: 0.08, resalePct: 0.35 },
    medium: { runningPct: 0.16, resalePct: 0.25 },
    high: { runningPct: 0.28, resalePct: 0.15 },
  },
  appliance: {
    low: { runningPct: 0.25, resalePct: 0.15 },
    medium: { runningPct: 0.55, resalePct: 0.1 },
    high: { runningPct: 0.95, resalePct: 0.05 },
  },
  car: {
    low: { runningPct: 0.4, resalePct: 0.5 },
    medium: { runningPct: 0.75, resalePct: 0.4 },
    high: { runningPct: 1.15, resalePct: 0.3 },
  },
  subscription: {
    low: { runningPct: 0.05, resalePct: 0 },
    medium: { runningPct: 0.15, resalePct: 0 },
    high: { runningPct: 0.3, resalePct: 0 },
  },
};

const CATEGORY_RISKS: Record<DiscoveryCategory, string[]> = {
  device: [
    'Accessories, cases & chargers add 5–10% upfront.',
    'Battery or screen repairs out of warranty.',
    'Resale value drops sharply after year 2–3.',
  ],
  appliance: [
    'Electricity tariff often exceeds the sticker price over 5+ years.',
    'Annual filter/servicing and installation fees.',
  ],
  car: [
    'Depreciation is usually the largest silent cost.',
    'Insurance, fuel/charging, tires & registration compound yearly.',
  ],
  subscription: [
    'Annual renewal price hikes compound silently.',
    'Unused months inflate effective cost per use.',
  ],
};

export function scanDecision(input: ScanDecisionInput): ScanDecisionResult {
  const safePrice = Math.max(0, Number.isFinite(input.headlinePrice) ? input.headlinePrice : 0);
  const safeYears = Math.max(0.5, Math.min(30, Number.isFinite(input.years) ? input.years : 3));
  const months = Math.max(1, Math.round(safeYears * 12));

  const profile = UPKEEP_MULTIPLIER[input.category][input.upkeep];

  if (input.category === 'subscription') {
    const hikePct = input.upkeep === 'low' ? 3 : input.upkeep === 'medium' ? 8 : 15;
    const baseTotal = safePrice * months;
    const estimatedTotalCost = round2(baseTotal * (1 + profile.runningPct));
    const estimatedMonthlyCost = round2(estimatedTotalCost / months);
    const hiddenCostPct = Math.round(profile.runningPct * 100);

    return {
      recommendedTemplate: 'subscription',
      estimatedTotalCost,
      estimatedMonthlyCost,
      hiddenCostPct,
      hiddenRisks: CATEGORY_RISKS.subscription,
      prefillValues: {
        monthlyPrice: safePrice,
        durationMonths: months,
        annualIncreasePct: hikePct,
        usesPerMonth: 8,
        monthsActuallyUsed: months,
      },
      verdict: `A ${formatMoney(safePrice, input.currency, input.locale)}/mo plan with ${hikePct}% annual hikes costs ~${formatMoney(estimatedTotalCost, input.currency, input.locale)} over ${safeYears} years.`,
    };
  }

  const runningTotal = safePrice * profile.runningPct;
  const resaleValue = round2(safePrice * profile.resalePct);
  const estimatedTotalCost = round2(
    Math.max(0, safePrice + runningTotal - resaleValue),
  );
  const estimatedMonthlyCost = round2(estimatedTotalCost / months);
  const hiddenCostPct =
    safePrice > 0 ? Math.round((runningTotal / safePrice) * 100) : 0;

  let prefillValues: Record<string, number> = {};
  if (input.category === 'device') {
    prefillValues = {
      purchasePrice: safePrice,
      accessories: round2(safePrice * 0.05),
      setupOneTime: 0,
      extendedWarranty: 0,
      monthlyRecurring: 0,
      expectedRepairs: round2(runningTotal * 0.7),
      ownershipYears: safeYears,
      resaleValue,
    };
  } else if (input.category === 'appliance') {
    prefillValues = {
      purchasePrice: safePrice,
      installation: round2(safePrice * 0.05),
      powerWatts: input.upkeep === 'low' ? 400 : input.upkeep === 'medium' ? 1000 : 1800,
      hoursPerDay: 4,
      daysPerYear: 365,
      tariffPerKWh: input.currency === 'INR' ? 8 : 0.16,
      annualMaintenance: round2((runningTotal * 0.2) / safeYears),
      expectedRepairs: round2(runningTotal * 0.15),
      ownershipYears: safeYears,
      resaleValue,
    };
  } else {
    prefillValues = {
      purchasePrice: safePrice,
      annualFuelCost: round2((runningTotal * 0.45) / safeYears),
      annualInsurance: round2((runningTotal * 0.3) / safeYears),
      annualMaintenance: round2((runningTotal * 0.18) / safeYears),
      annualTaxRegistration: round2((runningTotal * 0.07) / safeYears),
      ownershipYears: safeYears,
      resaleValue,
    };
  }

  return {
    recommendedTemplate: input.category,
    estimatedTotalCost,
    estimatedMonthlyCost,
    hiddenCostPct,
    hiddenRisks: CATEGORY_RISKS[input.category],
    prefillValues,
    verdict: `Real ownership is ~${formatMoney(estimatedMonthlyCost, input.currency, input.locale)}/mo (${hiddenCostPct}% in hidden running/upkeep costs, offset by ${formatMoney(resaleValue, input.currency, input.locale)} resale).`,
  };
}

export interface ParsedProductUrl {
  valid: boolean;
  hostname: string;
  marketplace: string;
  extractedTitle: string;
  suggestedCategory: DiscoveryCategory | null;
  extractedPrice: number | null;
  requiresUserVerification: string[];
  error?: string;
}

const KNOWN_MARKETPLACES: [RegExp, string][] = [
  [/amazon\./i, 'Amazon'],
  [/flipkart\.com/i, 'Flipkart'],
  [/bestbuy\.com/i, 'Best Buy'],
  [/apple\.com/i, 'Apple'],
  [/walmart\.com/i, 'Walmart'],
  [/croma\.com/i, 'Croma'],
  [/reliancedigital\.in/i, 'Reliance Digital'],
];

function inferCategoryFromText(text: string): DiscoveryCategory | null {
  const lower = text.toLowerCase();
  if (/(washer|dryer|fridge|refrigerator|ac\b|air-conditioner|microwave|dishwasher)/.test(lower)) {
    return 'appliance';
  }
  if (/(car\b|sedan|suv|ev\b|vehicle|civic|corolla|tesla|nexon|creta)/.test(lower)) {
    return 'car';
  }
  if (/(subscription|monthly|plan|saas|membership|pro-plan|cloud-storage)/.test(lower)) {
    return 'subscription';
  }
  if (/(laptop|macbook|iphone|pixel|phone|tablet|ipad|monitor|headphones|watch|camera)/.test(lower)) {
    return 'device';
  }
  return null;
}

/**
 * Parses a product listing URL locally without inventing prices or specs.
 * Any missing fields are explicitly returned in `requiresUserVerification`.
 */
export function parseProductUrl(rawUrl: string): ParsedProductUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      hostname: '',
      marketplace: '',
      extractedTitle: '',
      suggestedCategory: null,
      extractedPrice: null,
      requiresUserVerification: ['price', 'category'],
      error: 'Enter a product URL starting with https://',
    };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      valid: false,
      hostname: '',
      marketplace: '',
      extractedTitle: '',
      suggestedCategory: null,
      extractedPrice: null,
      requiresUserVerification: ['price', 'category'],
      error: 'Invalid URL format.',
    };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return {
      valid: false,
      hostname: '',
      marketplace: '',
      extractedTitle: '',
      suggestedCategory: null,
      extractedPrice: null,
      requiresUserVerification: ['price', 'category'],
      error: 'Only http/https product URLs are supported.',
    };
  }

  const hostname = url.hostname.replace(/^www\./i, '');
  const matched = KNOWN_MARKETPLACES.find(([re]) => re.test(hostname));
  const marketplace = matched ? matched[1] : hostname;

  const segments = url.pathname
    .split('/')
    .map((s) => decodeURIComponent(s))
    .filter((s) => s.length > 2 && !/^(dp|gp|product|p|itm|shop|buy)$/i.test(s));

  const bestSegment =
    segments.find((s) => /[a-z]/i.test(s) && s.includes('-')) ??
    segments[0] ??
    '';

  const extractedTitle = bestSegment
    .replace(/[-_]+/g, ' ')
    .replace(/\b[B0-9A-Z]{10}\b/g, '')
    .trim()
    .slice(0, 80);

  const priceParam =
    url.searchParams.get('price') ?? url.searchParams.get('amount');
  const parsedPrice =
    priceParam !== null && /^\d+(\.\d{1,2})?$/.test(priceParam)
      ? Number(priceParam)
      : null;

  const suggestedCategory = inferCategoryFromText(`${extractedTitle} ${url.pathname}`);
  const requiresUserVerification: string[] = [];
  if (parsedPrice === null) requiresUserVerification.push('price');
  if (!suggestedCategory) requiresUserVerification.push('category');
  requiresUserVerification.push('ownershipYears');

  return {
    valid: true,
    hostname,
    marketplace,
    extractedTitle: extractedTitle || 'Product listing',
    suggestedCategory,
    extractedPrice: parsedPrice,
    requiresUserVerification,
  };
}
