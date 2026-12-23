/**
 * Per-URL content dates — the single source of truth for:
 *   - sitemap <lastmod> (app/sitemap.ts)
 *   - JSON-LD dateModified on calculator pages
 *   - the visible "Last updated" line on calculator pages
 *
 * UPDATE THE RELEVANT DATE whenever you make a meaningful content change to
 * a page (copy, math, defaults, FAQs). Do NOT use new Date() here — lastmod
 * must reflect real content changes, not build timestamps, or search engines
 * learn to ignore it.
 */

/** Calculator pages: slug -> last meaningful content change (YYYY-MM-DD). */
export const calculatorLastUpdated: Record<string, string> = {
  // 2026-11-30: PMMS fallback rates and served as-of disclosure (ENG-598)
  'mortgage-cost': '2026-12-15', // H1 and title lead with "Mortgage Calculator"
  affordability: '2026-11-30',
  'down-payment': '2026-11-30',
  'rent-vs-buy': '2026-11-30',
  refinance: '2026-11-30',
  'cash-out-refi': '2026-11-30',
  'recast-vs-refi': '2026-11-30',
  'loan-timeline': '2026-11-30',
  payoff: '2026-12-18', // shorter auto-loan terms in the Loan Term dropdown
  'interest-sensitivity': '2026-11-30',
  amortization: '2026-11-30',
  dti: '2026-10-18',
  'closing-costs': '2026-11-30',
  pmi: '2026-11-30',
  fha: '2026-11-30',
  va: '2026-11-30',
};

/** Static / index pages: path -> last meaningful content change. */
export const staticPageLastUpdated: Record<string, string> = {
  '/': '2026-11-30', // homepage hero uses the mortgage-cost default rate
  '/calculators': '2026-11-30', // calculator index reflects calculator content
  '/guides': '2026-12-05', // interest-early, higher-rate, and DTI-before-buying guides
  '/learn': '2026-02-16',
  '/compare': '2026-11-19',
  '/privacy': '2026-12-08', // paid-link disclosure
  '/terms': '2026-10-18',
  '/about': '2026-12-08', // independence bullet mentions paid links
  '/affiliate-disclosure': '2026-12-08',
  '/scenario': '2026-10-18',
  '/embed': '2026-10-18',
  '/for-loan-officers': '2026-11-30',
  '/methodology': '2026-11-30',
  '/mortgage-calculator': '2026-12-15', // state mortgage calculator pages launched
};

/**
 * Fallback lastmod for guide articles that do not set Guide.dateModified.
 * The down payment guide sets its own date on the Guide record.
 */
export const guidesLastUpdated = '2026-11-19';

/** Comparison pages (content lives in lib/comparisons/comparisonData.ts). */
export const comparisonsLastUpdated = '2026-11-19';

/** Definition / glossary pages (content lives in lib/definitions/definitionData.ts). */
export const definitionsLastUpdated = '2026-02-16';

export function getCalculatorLastUpdated(slug: string): string {
  return calculatorLastUpdated[slug] ?? '2026-10-18';
}
