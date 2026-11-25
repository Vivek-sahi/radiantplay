// FY26 numbers for the film's Liveboard, from the Finance model the Workbook prototype uses
// (WorkbookInThoughtSpot/data/financeModel.json, totals worked out once, 3 Nov 2026), so the
// Liveboard at the start of the film and the workbook later show the same business.

export const REGIONS = ['APAC', 'EMEA', 'LATAM', 'NA'];
/** Revenue by region, US$ billions: actual and plan. */
export const ACTUAL = [2.278, 2.947, 1.251, 1.689];
export const PLAN = [2.278, 2.949, 1.250, 1.688];
/** Gross margin by region, %. */
export const MARGIN = [53.7, 53.2, 49.2, 48.4];
/** Total revenue by quarter, US$ millions. */
export const QUARTERS = ['Q3 24', 'Q4 24', 'Q1 25', 'Q2 25', 'Q3 25', 'Q4 25', 'Q1 26', 'Q2 26'];
export const BY_QUARTER = [681, 781, 879, 982, 1072, 1159, 1257, 1354];

export const KPIS = [
  { title: 'Actual revenue', value: 'US$8.16B', period: 'FY26 to date', trend: 18.2, trendLabel: 'vs FY25', spark: [681, 781, 879, 982, 1072, 1159, 1257, 1354] },
  { title: 'Plan revenue', value: 'US$8.17B', period: 'FY26 to date', trend: 0.0, trendLabel: 'actual vs plan', spark: [690, 785, 880, 980, 1070, 1160, 1255, 1355] },
  { title: 'Variance to plan', value: '−US$1.1M', period: 'FY26 to date', trend: -0.01, trendLabel: 'of plan', spark: [2, 1, 0, -1, 0, 1, -1, -1] },
  { title: 'Gross margin', value: '51.7%', period: 'FY26 to date', trend: 0.4, trendLabel: 'vs FY25', spark: [50.8, 51.0, 51.2, 51.1, 51.4, 51.5, 51.6, 51.7] },
];
