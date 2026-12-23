# TrueDeal Architectural Decisions

- **D-001**: First product = TrueDeal (`TrueCost` + `BetterDeal`, all 6 templates in v1).
- **D-002**: Expo + React Native + TypeScript (strict) + Expo Router for Web, Android, and iOS.
- **D-003**: No backend, no login, no tracking SDKs in v1; all data stored locally on device with JSON export/import backup.
- **D-004**: All calculation formulas live in pure TypeScript (`src/engine/`) with 100% unit test line coverage; UI never computes.
- **D-005**: Styling uses `StyleSheet` + central design tokens (`src/theme/tokens.ts`); charts use custom `react-native-svg` components.
- **D-006**: Job comparisons use Income/Time net value (`netMonthly - V * committedHours`) as primary winner and display Effective Hourly Rate as supporting context.
- **D-007**: Product break-even excludes resale value from upfront cost and applies resale at the end of ownership.
- **D-008**: AI explanations (`Groq` via Cloudflare Worker) are deferred to v1.1 behind a feature flag.
- **D-009**: Web launch first on Cloudflare Pages, followed by Android preview/Play Store and iOS via EAS.
