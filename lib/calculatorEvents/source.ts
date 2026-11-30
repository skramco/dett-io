import { sanitizeReferringDomain } from '../embed/options';

export type CalculatorEventSource = 'site' | 'embed' | 'lo';

/** Embed wins over a /lo/ path. Loan-officer pages are detected from the path. */
export function calculatorEventSource(isEmbed: boolean, pathname: string): CalculatorEventSource {
  if (isEmbed) return 'embed';
  if (pathname.startsWith('/lo/')) return 'lo';
  return 'site';
}

/**
 * Referring domain is hostname-only and only for embeds.
 * Site and loan-officer events always store null.
 */
export function referringDomainForSource(
  source: CalculatorEventSource,
  raw: string | null | undefined
): string | null {
  if (source !== 'embed') return null;
  return sanitizeReferringDomain(raw);
}
