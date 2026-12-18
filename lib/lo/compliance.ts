import { RATES_AS_OF_LABEL } from '@/lib/rates/defaultRates';
import type { ServedRateAttribution } from '@/lib/rates/servedRateLabel';
import type { EqualHousingVariant } from '@/lib/lo/profile';

/** Plain text. Do not wrap this in a link. */
export const TECHNOLOGY_LINE =
  'Technology by Dett.io, a d/b/a of Knowe LLC. Dett.io is not a lender.';

export const LICENSING_LINE = 'For licensing information, go to: www.nmlsconsumeraccess.org.';

export const NOT_A_COMMITMENT_LINE =
  'This is not a commitment to lend. All loans are subject to credit approval and underwriting.';

export const LO_SUPPLIED_STATE_NOTE =
  'State licensing lines are built from details supplied by the loan officer. Dett does not certify them.';

/**
 * Equal housing logos, hosted in /public/compliance. Traced from the official
 * HUD artwork (fheo400.eps, hud.gov/contactus/hudgraphics). The Lender version
 * reuses the HUD house mark; see the comment in each SVG.
 */
export function equalHousingLogoSrc(variant: EqualHousingVariant): string {
  return variant === 'lender' ? '/compliance/equal-housing-lender.svg' : '/compliance/equal-housing-opportunity.svg';
}

/**
 * Payment, down payment and rate figures on the live flyer page, shown as soon
 * as it opens. On by Mark's call, Dec 18 2026, to match the printed flyer
 * (FLYER_PRINT_PAYMENT_FIGURES): the figures sit beside the estimated APR, the
 * down payment and the repayment terms that 12 CFR 1026.24(d)(2) asks for.
 * Off, the live flyer shows figures only after the visitor changes an input.
 */
export const FLYER_PAYMENT_FIGURES = true as boolean;

/**
 * Payment figures on the printed flyer (the officer's sample flyer and a
 * buyer's "Print my flyer"). On by Mark's call, Dec 18 2026: every rate prints
 * with an APR Dett estimates from the sample fees (estimateApr in
 * lib/lo/flyerPayment.ts), along with the down payment and repayment terms
 * that 12 CFR 1026.24(d)(2) asks for. Dett is not the creditor, so the APR is
 * labeled an estimate.
 */
export const FLYER_PRINT_PAYMENT_FIGURES = true as boolean;

export const FLYER_QR_HEADING = 'What would this home cost you each month?';

export function flyerQrBody(loName: string): string {
  return `Scan to estimate your payment with ${loName}'s calculator. Estimates only, not a loan offer.`;
}

export const ILLUSTRATION_LABEL_BEFORE_SOURCE =
  'The starting rate in this calculator is a recent national market average (';

export const ILLUSTRATION_LABEL_AFTER_SOURCE =
  '), shown for illustration only. It is not an APR and not a rate quote, offer or commitment to lend from ';

export const ILLUSTRATION_LABEL_AFTER_NAMES =
  '. Your actual rate, APR and payment depend on your credit, loan amount, property and other factors. Results are estimates and may not include taxes, insurance, mortgage insurance or HOA dues unless shown.';

export function equalHousingLabel(variant: EqualHousingVariant): string {
  return variant === 'lender' ? 'Equal Housing Lender' : 'Equal Housing Opportunity';
}

/**
 * Parenthetical source for the Section 3 label.
 * PMMS: source name plus that series' week (CSV week, or the stored defaultRates week).
 * Anything else: the week only. The sentence already says "a recent national market average"
 * and must not gain a PMMS name. Today's date is never used.
 */
export function illustrationSourceFill(attribution: ServedRateAttribution | null): string {
  const week = attribution?.weekLabel ?? RATES_AS_OF_LABEL;
  if (attribution?.attributesToPmms) {
    return `${attribution.sourceText}, ${week}`;
  }
  return week;
}

export function illustrationLabelText(args: {
  loName: string;
  companyName: string;
  attribution: ServedRateAttribution | null;
}): string {
  const source = illustrationSourceFill(args.attribution);
  return `${ILLUSTRATION_LABEL_BEFORE_SOURCE}${source}${ILLUSTRATION_LABEL_AFTER_SOURCE}${args.loName} or ${args.companyName}${ILLUSTRATION_LABEL_AFTER_NAMES}`;
}
