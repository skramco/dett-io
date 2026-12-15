/**
 * Per-calculator review metadata.
 *
 * Deprecated for display: the visible "Last updated" label on calculator pages
 * now reads lib/seo/contentDates.ts, the same source as the sitemap lastmod
 * and JSON-LD dateModified, so the three dates always agree.
 */
export interface CalculatorMeta {
  lastUpdated: string;
}

export const calculatorMeta: Record<string, CalculatorMeta> = {
  'mortgage-cost': { lastUpdated: '2026-10-18' },
  affordability: { lastUpdated: '2026-10-18' },
  'down-payment': { lastUpdated: '2026-10-18' },
  'rent-vs-buy': { lastUpdated: '2026-10-18' },
  refinance: { lastUpdated: '2026-10-18' },
  'cash-out-refi': { lastUpdated: '2026-10-18' },
  'recast-vs-refi': { lastUpdated: '2026-10-18' },
  'loan-timeline': { lastUpdated: '2026-10-19' },
  payoff: { lastUpdated: '2026-10-18' },
  'interest-sensitivity': { lastUpdated: '2026-10-18' },
  amortization: { lastUpdated: '2026-10-18' },
  dti: { lastUpdated: '2026-10-18' },
  'closing-costs': { lastUpdated: '2026-10-18' },
  pmi: { lastUpdated: '2026-10-18' },
  fha: { lastUpdated: '2026-10-18' },
  va: { lastUpdated: '2026-10-18' },
};

/** Formats an ISO date (YYYY-MM-DD) as e.g. "October 18, 2026". */
export function formatLastUpdated(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function getCalculatorLastUpdated(slug: string): string | null {
  const meta = calculatorMeta[slug];
  return meta ? meta.lastUpdated : null;
}
