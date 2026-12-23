# TrueDeal — Calculation Engine & Data Models (v1.0-stable)

## 1. Calculation Engine (`src/engine/`)

All engine functions are pure TypeScript (no React/UI imports) and return `EngineResult<T>`:

```ts
interface EngineResult<T> {
  value: T;
  breakdown: { label: string; amount: number; isDeduction?: boolean }[];
  warnings: string[];
}
```

| Function | File | Purpose |
| :--- | :--- | :--- |
| `calculateDeviceTco(input)` | [tco.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/tco.ts) | Device TCO (`purchasePrice + accessories + setupOneTime + extendedWarranty + monthlyRecurring*months + expectedRepairs - resaleValue`), plus `perMonth`, `perDay`, optional `perUse` (`usesPerYear`), and optional `perHourOfUse` (`hoursPerDay`). |
| `calculateApplianceTco(input)` | [appliance.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/appliance.ts) | Appliance TCO including `kWhPerYear` (from watts × hours × days/1000 or `ratedKWhPerYear`), `energyCost`, `annualMaintenance`, `expectedRepairs`, minus `resaleValue`. |
| `calculateSubscriptionTco(input)` | [subscription.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/subscription.ts) | Month-by-month compounding annual price hikes, `costPerUse`, `wastedSpend` for unused months, and `effectiveCostPerUse`. |
| `compareSubscriptionPlans(input)` | [subscription.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/subscription.ts) | Monthly vs. annual plan comparison, `savingWithAnnual`, and `breakEvenMonths = annualPrice / monthlyPrice`. |
| `compareDeviceProducts(a, b)` / `compareApplianceProducts(a, b)` | [compare.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/compare.ts) | Side-by-side comparison over `a.ownershipYears`, computing `breakEvenStatus` (`crosses \| always_a \| always_b \| equal`), `breakEvenMonths` (before end-of-ownership resale), and resale-at-end winner messages. |
| `compareJobs(a, b, valueOfTimePerHour)` | [job.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/job.ts) | Income/Time comparison (`netValueAtRate = netMonthly - V * committedHours`), supporting `effectiveHourly`, `valueOfTimeThreshold`, and dominance/equal-hours guards. |
| `buildCumulativeCostSeries(...)` / `compareCostTimeThreshold(...)` | [sensitivity.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/sensitivity.ts) | Monthly cumulative cost curve (applying `resaleAtEnd` at final month) and Cost/Time threshold helper. |
| `formatMoney` / `formatDurationMonths` | [format.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/format.ts) | `Intl.NumberFormat` currency formatting with `—` fallback and human-readable duration strings. |
| Zod Schemas & Guards | [validate.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/engine/validate.ts) | `round2`, `safeDivide`, and input bounds (`>= 0`, `<= 1e12`, `work + commute <= 24`). |

---

## 2. Data Models (`src/templates/`, `src/store/`, `src/services/`)

- **Template Definitions** ([types.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/templates/types.ts), [definitions.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/templates/definitions.ts)):
  - `TemplateId`: `'device' | 'appliance' | 'subscription' | 'compare-product' | 'compare-subscription' | 'job'`
  - `FieldDef`: `{ key, label, unit, default, defaultInr?, min, max, maxInr?, step, stepInr?, help?, section, optional?, slider? }`
- **Zustand Stores**:
  - `useInputsStore` ([inputsStore.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/store/inputsStore.ts)): `forms`, `compareForms`, `activeDraft`.
  - `useHistoryStore` ([historyStore.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/store/historyStore.ts)): `items: HistoryItem[]`, `hydrated`.
  - `useSettingsStore` ([settingsStore.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/store/settingsStore.ts)): `currency`, `locale`, `theme`, `defaultYears`, `onboardingDone`.
- **Local Storage & Backup** ([storage.ts](file:///c:/Users/hp/OneDrive/Desktop/New%20folder/TrueDeal/src/services/storage.ts)):
  - Keys: `truedeal.settings.v1`, `truedeal.history.v1`, `ENGINE_VERSION = "1.0.0"`.
  - `parseImportedHistoryJson` validates every imported `HistoryItem` with Zod (`historyItemSchema`).
