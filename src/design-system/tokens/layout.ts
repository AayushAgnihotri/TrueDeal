export const dsLayout = {
  minTouchTarget: 44,
  minSupportedWidth: 320,
  mobileBreakpoint: 390,
  tabletBreakpoint: 768,
  desktopBreakpoint: 1024,
  laptopBreakpoint: 1280,
  wideBreakpoint: 1440,
  maxContentWidth: 1680,
  sidebarExpandedWidth: 252,
  sidebarCollapsedWidth: 72,
} as const;

export const dsSpacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const dsRadius = {
  sharp: 4,
  input: 8,
  card: 10,
  panel: 14,
  pill: 999,
} as const;
