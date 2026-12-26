export interface LedgerToolItem {
  num: string;
  name: string;
  route: string;
  summary: string;
  example: string;
}

export const LEDGER_TOOLS: LedgerToolItem[] = [
  {
    num: '01',
    name: 'TrueCost',
    route: '/truecost',
    summary: 'Dial in lifetime ownership across purchase, energy, repairs, and resale.',
    example: 'Illustrative: Flagship laptop vs budget model over 4 years.',
  },
  {
    num: '02',
    name: 'BetterDeal',
    route: '/betterdeal',
    summary: 'Split two options apart and locate the exact break-even flip point.',
    example: 'Illustrative: Higher salary + commute vs lower pay near home.',
  },
  {
    num: '03',
    name: 'Decision Studio',
    route: '/studio',
    summary: 'Weigh criteria across up to five alternatives with live priority bars.',
    example: 'Illustrative: Three offers weighted by pay, time, and risk.',
  },
  {
    num: '04',
    name: 'Decision Twin',
    route: '/twin',
    summary: 'Step forward 1Y, 3Y, 5Y, and 10Y with overlapping life events.',
    example: 'Illustrative: Relocation + vehicle loan + savings runway.',
  },
  {
    num: '05',
    name: 'LifeMap',
    route: '/lifemap',
    summary: 'Slide commitment timelines together and surface orange collision windows.',
    example: 'Illustrative: Delaying a course to protect mid-year cash flow.',
  },
  {
    num: '06',
    name: 'Opportunity Radar',
    route: '/radar',
    summary: 'Sweep saved decisions for assumption ticks and trajectory drift.',
    example: 'Illustrative: Rent hike bending a stay-put comparison.',
  },
  {
    num: '07',
    name: 'Decision Scanner',
    route: '/discover',
    summary: 'Scan product outlines top to bottom and lock verified fields.',
    example: 'Illustrative: Structured appliance specs before TrueCost.',
  },
];

export const LIFECYCLE_STAGES = [
  { id: 'CREATE', desc: 'Capture your decision, alternatives, and assumptions.' },
  { id: 'EVALUATE', desc: 'Calculate deterministic costs, trade-offs, and flip points.' },
  { id: 'SIMULATE', desc: 'Project multi-year cash flow and life events forward.' },
  { id: 'CONNECT', desc: 'Combine active decisions in LifeMap to catch collisions.' },
  { id: 'MONITOR', desc: 'Track renewals, price shifts, and assumption drift.' },
  { id: 'REASSESS', desc: 'Revisit the decision whenever reality changes.' },
] as const;

export const CITY_BEATS = [
  {
    num: '01',
    heading: 'Decision Studio',
    copy: 'Weigh the options on what matters to you.',
  },
  {
    num: '02',
    heading: 'Decision Twin',
    copy: 'Run the same choice forward five years.',
  },
  {
    num: '03',
    heading: 'LifeMap',
    copy: "Check it against everything else you've committed to.",
  },
  {
    num: '04',
    heading: 'Opportunity Radar',
    copy: 'Watch for the one assumption that moves the answer.',
  },
] as const;

export const CITY_CLOSING =
  'See whether the original decision still holds when the numbers change.';
