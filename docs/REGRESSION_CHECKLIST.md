# TrueDeal v1.0-stable Regression Checklist

## Automated Gates
- [ ] `npx tsc --noEmit` exits with 0 errors
- [ ] `npx eslint .` exits with 0 errors
- [ ] `npm run test:coverage` passes (3/3 suites, 21/21 tests, 100% line coverage in `src/engine/`)
- [ ] `npx expo export --platform web` builds `dist/` cleanly

## 6 Calculator Templates
- [ ] `01` **TrueCost Device** (`/truecost/device`): Quick (60s) & Advanced (+7) modes, RotaryDial updates monthly/daily live cost, View Full Result opens `/result/draft`.
- [ ] `02` **TrueCost Appliance** (`/truecost/appliance`): Energy kWh × tariff calculation updates live, optional `ratedKWhPerYear` works.
- [ ] `03` **TrueCost Subscription** (`/truecost/subscription`): Duration dial + annual hike + unused months wasted spend.
- [ ] `04` **BetterDeal Product A vs B** (`/betterdeal/product`): Editable Option A/B names, Copy A → B, DecisionBalance + BreakEvenTimeline on `/result/draft`.
- [ ] `05` **BetterDeal Subscription Plans** (`/betterdeal/subscription`): Monthly vs Annual break-even months.
- [ ] `06` **BetterDeal Job Offer A vs B** (`/betterdeal/job`): Value-of-Time presets & slider, DecisionBalance flips at threshold, effective hourly rate shown as supporting context.

## Persistence, Sharing & Navigation
- [ ] **Save & Reload**: Changing Sensitivity slider on `/result/draft`, tapping **Save**, opening from `/history`, and reloading `/result/<id>` preserves overridden inputs.
- [ ] **JSON Backup**: Export JSON downloads `.json` (web) / shares `.json` (native); Import JSON accepts valid `.json` file or pasted JSON and rejects malformed items.
- [ ] **ShareCard**: **Download / Share PNG** and **Copy Text** work on `/result/*`.
- [ ] **Navigation**: Direct visit to `/betterdeal` or `/truecost` shows **← Back** returning to `/`.
- [ ] **Responsive**: Desktop (`1200px`) & Mobile (`375px`) render with 0 horizontal overflow and 0 console errors.
