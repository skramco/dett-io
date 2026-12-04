import { isCatalogCalculatorSlug } from '@/lib/lo/profile';
import type { LoPlanTier } from '@/lib/lo/tier';

/**
 * ENG-676 plan changes an LO makes from the dashboard.
 * cancel: the subscription ends at the end of the paid period. The page
 *   stays live until then, then goes private (lapsed).
 * downgrade: same end date, but the page then moves to the free plan with
 *   one of the calculators the LO already has on the paid plan.
 * resume: undoes a pending cancel or downgrade.
 * free: a lapsed page moves to the free plan with one of its saved calculators.
 */
export type SubscriptionAction = 'cancel' | 'downgrade' | 'resume' | 'free';

export interface SubscriptionChange {
  /** null leaves Stripe alone. */
  cancelAtPeriodEnd: boolean | null;
  freePlanChosen: boolean;
  freeCalculatorSlug: string | null;
}

export function parseSubscriptionAction(value: unknown): SubscriptionAction | null {
  return value === 'cancel' || value === 'downgrade' || value === 'resume' || value === 'free' ? value : null;
}

/**
 * Validates one plan change. The free calculator must be one the LO already
 * has on the page. Returns the writes to make, or an error for the LO.
 */
export function planSubscriptionChange(input: {
  action: SubscriptionAction;
  tier: LoPlanTier;
  hasSubscription: boolean;
  savedPicks: readonly string[];
  freeCalculatorSlug: unknown;
}): { ok: true; change: SubscriptionChange } | { ok: false; error: string } {
  const { action, tier } = input;
  if (tier === 'exempt') return { ok: false, error: 'Sample pages do not have a plan to change.' };

  if (action === 'cancel' || action === 'resume') {
    if (tier !== 'paid' || !input.hasSubscription) return { ok: false, error: 'There is no active plan to change.' };
    return {
      ok: true,
      change: { cancelAtPeriodEnd: action === 'cancel', freePlanChosen: false, freeCalculatorSlug: null },
    };
  }

  const slug = typeof input.freeCalculatorSlug === 'string' ? input.freeCalculatorSlug.trim() : '';
  if (!isCatalogCalculatorSlug(slug) || !input.savedPicks.includes(slug)) {
    return { ok: false, error: 'Choose one of the calculators already on your page.' };
  }
  if (action === 'downgrade') {
    if (tier !== 'paid' || !input.hasSubscription) return { ok: false, error: 'There is no active plan to change.' };
    return { ok: true, change: { cancelAtPeriodEnd: true, freePlanChosen: true, freeCalculatorSlug: slug } };
  }
  // action === 'free'
  if (tier !== 'lapsed') return { ok: false, error: 'Your page is not waiting on a plan choice.' };
  return { ok: true, change: { cancelAtPeriodEnd: null, freePlanChosen: true, freeCalculatorSlug: slug } };
}
