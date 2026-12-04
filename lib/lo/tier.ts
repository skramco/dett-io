import { FREE_CALCULATORS } from '@/lib/lo/editorPlan';
import { AFFORDABILITY_CALCULATOR_SLUG, isCatalogCalculatorSlug } from '@/lib/lo/profile';

/**
 * ENG-676 plan tiers for LO pages. One page system with feature limits.
 * free: no subscription. One calculator of the LO's choice, Powered by always on.
 * paid: active Stripe subscription ($5/mo or $54/yr plus add-ons).
 * exempt: seeded sample pages. They behave like paid and never bill.
 * A canceled or lapsed subscription falls back to free. It does not 404 the page.
 */
export type LoPlanTier = 'free' | 'paid' | 'exempt';

export type LoPaidFeature =
  | 'extra_calculators'
  | 'save_share'
  | 'lead_email'
  | 'analytics'
  | 'qr_codes'
  | 'flyers'
  | 'remove_branding';

export function loPlanTier(profile: {
  billing_exempt: boolean | null | undefined;
  subscription_status: string | null | undefined;
}): LoPlanTier {
  if (profile.billing_exempt === true) return 'exempt';
  if (profile.subscription_status === 'active') return 'paid';
  return 'free';
}

/** Every paid feature is off on the free plan and on for paid and exempt pages. */
export function loHasFeature(tier: LoPlanTier, feature: LoPaidFeature): boolean {
  return tier !== 'free' && feature in UPGRADE_PROMPTS;
}

/** Short upgrade prompts shown where a free LO reaches a paid feature. */
export const UPGRADE_PROMPTS: Record<LoPaidFeature, string> = {
  extra_calculators:
    'The free plan shows 1 calculator. The $5 plan shows 4, and you can add more for $1/mo each or $3/mo for all 12 extras.',
  save_share: 'Borrower save and share comes with the $5 plan.',
  lead_email: 'Opt-in lead delivery by email comes with the $5 plan.',
  analytics: 'Analytics come with the $5 plan.',
  qr_codes: 'QR codes for your page and your property flyers come with the $5 plan.',
  flyers: 'Property flyers come with the $5 plan. Your first 2 flyers are free, then $2 each.',
  remove_branding:
    'Free pages always show "Powered by Dett.io". Removing it is a $20/mo add-on on the $5 plan.',
};

/** Stored free-plan pick, or Affordability when the stored value is not a catalog slug. */
export function freeCalculatorSlug(value: string | null | undefined): string {
  const slug = typeof value === 'string' ? value.trim() : '';
  return isCatalogCalculatorSlug(slug) ? slug : AFFORDABILITY_CALCULATOR_SLUG;
}

/**
 * Calculators a page shows. A free page shows exactly the one the LO chose.
 * Paid and exempt pages show their saved picks. The saved picks stay stored
 * on a free page so they come back when the LO subscribes again.
 */
export function visiblePicksForTier<T extends { slug: string; sortOrder: number }>(
  tier: LoPlanTier,
  savedPicks: readonly T[],
  freeSlug: string | null | undefined,
): { slug: string; sortOrder: number }[] {
  if (tier === 'free') {
    return [{ slug: freeCalculatorSlug(freeSlug), sortOrder: 0 }].slice(0, FREE_CALCULATORS);
  }
  return savedPicks.map((pick) => ({ slug: pick.slug, sortOrder: pick.sortOrder }));
}
