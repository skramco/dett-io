import { CREDIT_PACK_DOLLARS, FREE_FLYERS_PER_NMLS, PAGE_COST_CENTS } from '@/lib/lo/editorPlan';

/**
 * ENG-676 flyer pricing. The first FREE_FLYERS_PER_NMLS flyers are free per
 * NMLS ID, for the life of that ID, across every account that has ever used
 * it. After that, each flyer spends $2 of credit the LO bought (a credit
 * pack). With no free flyers and less than $2 of credit, the flyer does not
 * publish and the LO is asked to buy credits. No card is charged per flyer.
 * Every flyer lasts PROPERTY_PAGE_LIFE_DAYS.
 *
 * lo_publish_flyer() in lib/supabase/lo-free-tier.sql enforces the same rule
 * in the database, keyed by the approved NMLS ID, under a lock on that ID.
 */
export type FlyerChargeKind = 'free' | 'credit';

export function freeFlyersLeft(freeUsed: number): number {
  return Math.max(0, FREE_FLYERS_PER_NMLS - Math.max(0, Math.floor(freeUsed)));
}

/** How the next flyer is paid, or null when the LO needs to buy credits. */
export function flyerChargeFor(input: { freeUsed: number; creditCents: number }): FlyerChargeKind | null {
  if (freeFlyersLeft(input.freeUsed) > 0) return 'free';
  if (input.creditCents >= PAGE_COST_CENTS) return 'credit';
  return null;
}

/** Flyers the current credit balance covers. */
export function flyersCovered(creditCents: number): number {
  return Math.max(0, Math.floor(creditCents / PAGE_COST_CENTS));
}

export class FlyerQuotaChangedError extends Error {
  constructor() {
    super('flyer quota changed');
    this.name = 'FlyerQuotaChangedError';
  }
}

export interface PublishFlyerDeps {
  /** Free flyers used by this NMLS ID, and credit left on this profile. */
  usage(): Promise<{ freeUsed: number; creditCents: number }>;
  /** Throws FlyerQuotaChangedError when the free flyers ran out in a race. */
  publishFree(): Promise<string>;
  /** Throws FlyerQuotaChangedError when the credit ran out in a race. */
  publishWithCredit(): Promise<string>;
  insertExempt(): Promise<string>;
}

export const FLYER_NEEDS_CREDITS = `Your free flyers are used and your credit is under $2. Buy a $${CREDIT_PACK_DOLLARS} credit pack in your dashboard, then publish.`;
export const FLYER_NEEDS_PAID_PLAN = `You used your ${FREE_FLYERS_PER_NMLS} free flyers. More flyers come with the Solo Originator plan, at $${PAGE_COST_CENTS / 100} each from credits you buy.`;
export const FLYER_SAVE_FAILED = 'That flyer did not publish. No credit was spent. Try again shortly.';

export type PublishFlyerResult =
  | { ok: true; pageId: string; charged: FlyerChargeKind | 'exempt'; freeLeft: number }
  | { ok: false; error: string; needsCredits?: true; upgrade?: true };

/**
 * Publishes one flyer: free first, then $2 of credit. Never charges a card.
 * creditAllowed is false on the free plan: it gets the free flyers only.
 */
export async function publishFlyer(
  input: { exempt: boolean; creditAllowed?: boolean },
  deps: PublishFlyerDeps,
): Promise<PublishFlyerResult> {
  const creditAllowed = input.creditAllowed !== false;
  if (input.exempt) {
    return { ok: true, pageId: await deps.insertExempt(), charged: 'exempt', freeLeft: FREE_FLYERS_PER_NMLS };
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const usage = await deps.usage();
    if (!creditAllowed && freeFlyersLeft(usage.freeUsed) === 0) {
      return { ok: false, error: FLYER_NEEDS_PAID_PLAN, upgrade: true };
    }
    const kind = flyerChargeFor(usage);
    if (!kind) return { ok: false, error: FLYER_NEEDS_CREDITS, needsCredits: true };
    try {
      const pageId = kind === 'free' ? await deps.publishFree() : await deps.publishWithCredit();
      return {
        ok: true,
        pageId,
        charged: kind,
        freeLeft: kind === 'free' ? freeFlyersLeft(usage.freeUsed + 1) : 0,
      };
    } catch (error) {
      if (error instanceof FlyerQuotaChangedError) continue;
      throw error;
    }
  }
  return { ok: false, error: FLYER_SAVE_FAILED };
}
