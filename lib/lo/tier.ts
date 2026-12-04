import { FREE_CALCULATORS } from '@/lib/lo/editorPlan';
import { isCatalogCalculatorSlug } from '@/lib/lo/profile';

/**
 * ENG-676 plan tiers for LO pages. One page system with feature limits.
 * free: never subscribed, or chose the free plan. One calculator of the LO's
 *   choice, Powered by always on.
 * paid: active Stripe subscription ($5/mo or $54/yr plus add-ons). A canceled
 *   subscription stays active, and the page stays live, until the paid period ends.
 * lapsed: the subscription ended and the LO did not choose the free plan.
 *   The page is not public until they subscribe again or switch to free.
 * exempt: seeded sample pages. They behave like paid and never bill.
 */
export type LoPlanTier = 'free' | 'paid' | 'lapsed' | 'exempt';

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
  free_plan_chosen?: boolean | null;
}): LoPlanTier {
  if (profile.billing_exempt === true) return 'exempt';
  if (profile.subscription_status === 'active') return 'paid';
  if (profile.subscription_status === null || profile.subscription_status === undefined) return 'free';
  if (profile.free_plan_chosen === true) return 'free';
  return 'lapsed';
}

/** A lapsed page is not public. Every other tier can publish. */
export function loTierCanPublish(tier: LoPlanTier): boolean {
  return tier !== 'lapsed';
}

/** Every paid feature is on for paid and exempt pages and off otherwise. */
export function loHasFeature(tier: LoPlanTier, feature: LoPaidFeature): boolean {
  return (tier === 'paid' || tier === 'exempt') && feature in UPGRADE_PROMPTS;
}

/** Short upgrade prompts shown where a free LO reaches a paid feature. */
export const UPGRADE_PROMPTS: Record<LoPaidFeature, string> = {
  extra_calculators:
    'The free plan shows 1 calculator. The $5 plan shows 4, and you can add more for $1/mo each or $3/mo for all 12 extras.',
  save_share: 'Borrower save and share comes with the $5 plan.',
  lead_email: 'Opt-in lead delivery by email comes with the $5 plan.',
  analytics: 'Trends, calculator use, leads, and QR and flyer scans come with the $5 plan.',
  qr_codes: 'QR codes for your page and your property flyers come with the $5 plan.',
  flyers: 'Your first 2 property flyers are free on any plan. More flyers come with the $5 plan, at $2 each from credits you buy.',
  remove_branding:
    'Free pages always show "Powered by Dett.io". Removing it is a $20/mo add-on on the $5 plan.',
};

/** Stored free-plan pick, or null when none is chosen yet. There is no default. */
export function freeCalculatorSlug(value: string | null | undefined): string | null {
  const slug = typeof value === 'string' ? value.trim() : '';
  return isCatalogCalculatorSlug(slug) ? slug : null;
}

/**
 * Calculators a page shows. A free page shows exactly the one the LO chose,
 * or none until they choose. Paid and exempt pages show their saved picks.
 * The saved picks stay stored on a free page so they come back when the LO
 * subscribes again. A lapsed page shows nothing.
 */
export function visiblePicksForTier<T extends { slug: string; sortOrder: number }>(
  tier: LoPlanTier,
  savedPicks: readonly T[],
  freeSlug: string | null | undefined,
): { slug: string; sortOrder: number }[] {
  if (tier === 'lapsed') return [];
  if (tier === 'free') {
    const slug = freeCalculatorSlug(freeSlug);
    return slug ? [{ slug, sortOrder: 0 }].slice(0, FREE_CALCULATORS) : [];
  }
  return savedPicks.map((pick) => ({ slug: pick.slug, sortOrder: pick.sortOrder }));
}
