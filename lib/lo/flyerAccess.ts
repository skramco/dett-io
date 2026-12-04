import { freeFlyersLeft } from '@/lib/lo/flyerPricing';
import type { LoPlanTier } from '@/lib/lo/tier';

/**
 * Who can make property flyers (ENG-676).
 * full: paid and sample pages, free flyers first, then $2 of credit each.
 * free_only: the free plan, while its NMLS ID has free flyers left.
 * none: the free plan with no free flyers left, or a plan that ended.
 */
export type FlyerAccess = 'full' | 'free_only' | 'none';

export function flyerAccess(tier: LoPlanTier, freeUsed: number | null): FlyerAccess {
  if (tier === 'paid' || tier === 'exempt') return 'full';
  if (tier !== 'free') return 'none';
  // Before the NMLS ID is approved the count is unknown. Publishing still checks it.
  if (freeUsed === null) return 'free_only';
  return freeFlyersLeft(freeUsed) > 0 ? 'free_only' : 'none';
}
