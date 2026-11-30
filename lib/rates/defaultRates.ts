/**
 * Fallback market rates pre-filled into every calculator when the live feed
 * is unavailable, plus the as-of date disclosed for those figures.
 *
 * Refresh the PMMS figures at least monthly. Do not leave them more than
 * about 5 weeks stale. When you update them, change the values and
 * RATES_AS_OF_ISO below, and bump calculatorLastUpdated in
 * lib/seo/contentDates.ts for the affected calculators.
 *
 * thirtyYearFixed and fifteenYearFixed are the Freddie Mac PMMS pmms30 and
 * pmms15 values for RATES_AS_OF_ISO. fiveOneArm, fha30, and va30 are not PMMS
 * series: recent PMMS rows leave pmms51 empty, and FHA and VA are separate
 * products. Do not attribute those three to Freddie Mac PMMS.
 */

export const RATES_AS_OF_ISO = '2026-11-25';

/** "week of November 25, 2026". Uses the stored ISO date, never today's date. */
export function formatRateWeekLabel(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return `week of ${isoDate}`;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const formatted = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return `week of ${formatted}`;
}

export const RATES_AS_OF_LABEL = formatRateWeekLabel(RATES_AS_OF_ISO);

export const RATE_SOURCE = {
  name: 'Freddie Mac Primary Mortgage Market Survey (PMMS)',
  shortName: 'Freddie Mac PMMS',
  url: 'https://www.freddiemac.com/pmms',
};

export const DEFAULT_RATES = {
  thirtyYearFixed: 7.21,
  fifteenYearFixed: 6.54,
  /** Not a PMMS series. Recent surveys leave pmms51 empty. */
  fiveOneArm: 5.75,
  /** Not a PMMS series. FHA pricing is a separate product. */
  fha30: 6.5,
  /** Not a PMMS series. VA pricing is a separate product. */
  va30: 6.25,
} as const;

export type RateKey = keyof typeof DEFAULT_RATES;

export const RATE_LABELS: Record<RateKey, string> = {
  thirtyYearFixed: '30-yr fixed',
  fifteenYearFixed: '15-yr fixed',
  fiveOneArm: '5/1 ARM',
  fha30: 'FHA 30-yr',
  va30: 'VA 30-yr',
};

/**
 * Which default rates each calculator pre-fills, so the on-page disclosure
 * can list exactly the rates that calculator uses.
 */
export const CALCULATOR_RATE_KEYS: Record<string, RateKey[]> = {
  'mortgage-cost': ['thirtyYearFixed'],
  affordability: ['thirtyYearFixed'],
  'down-payment': ['thirtyYearFixed'],
  'rent-vs-buy': ['thirtyYearFixed'],
  refinance: ['thirtyYearFixed'],
  'cash-out-refi': ['thirtyYearFixed'],
  'recast-vs-refi': ['thirtyYearFixed'],
  'loan-timeline': ['thirtyYearFixed', 'fiveOneArm', 'fifteenYearFixed'],
  payoff: ['thirtyYearFixed'],
  'interest-sensitivity': ['thirtyYearFixed'],
  amortization: ['thirtyYearFixed'],
  dti: [], // no rate inputs
  'closing-costs': ['thirtyYearFixed'],
  pmi: ['thirtyYearFixed'],
  fha: ['fha30'],
  va: ['va30'],
};

export function formatRate(value: number): string {
  return `${value.toFixed(2).replace(/\.?0+$/, '')}%`;
}
