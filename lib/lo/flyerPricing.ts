import { FREE_FLYERS_PER_NMLS, PAGE_COST_CENTS } from '@/lib/lo/editorPlan';

/**
 * ENG-676 flyer pricing. The first FREE_FLYERS_PER_NMLS flyers are free per
 * NMLS ID, for the life of that ID, across every account that has ever used
 * it. After that, each flyer is a $2 card charge. Legacy credits from the old
 * $20 credit pack are spent before the card, so nobody loses money they paid.
 * Every flyer lasts PROPERTY_PAGE_LIFE_DAYS.
 *
 * lo_publish_flyer() in lib/supabase/lo-free-tier.sql enforces the same rule
 * in the database, keyed by the verified NMLS ID, under a lock on that ID.
 */
export type FlyerChargeKind = 'free' | 'credit' | 'card';

export function freeFlyersLeft(freeUsed: number): number {
  return Math.max(0, FREE_FLYERS_PER_NMLS - Math.max(0, Math.floor(freeUsed)));
}

export function flyerChargeFor(input: { freeUsed: number; legacyCreditCents: number }): FlyerChargeKind {
  if (freeFlyersLeft(input.freeUsed) > 0) return 'free';
  if (input.legacyCreditCents >= PAGE_COST_CENTS) return 'credit';
  return 'card';
}

/** Price shown before publishing, in cents. Legacy credit counts as already paid. */
export function flyerPriceCents(kind: FlyerChargeKind): number {
  return kind === 'card' ? PAGE_COST_CENTS : 0;
}

export class FlyerQuotaChangedError extends Error {
  constructor() {
    super('flyer quota changed');
    this.name = 'FlyerQuotaChangedError';
  }
}

export interface PublishFlyerDeps {
  /** Free flyers used by this NMLS ID, and legacy credit left on this profile. */
  usage(): Promise<{ freeUsed: number; legacyCreditCents: number }>;
  /** Throws FlyerQuotaChangedError when the free flyers ran out in a race. */
  publishFree(): Promise<string>;
  /** Throws FlyerQuotaChangedError when the legacy credit ran out in a race. */
  publishWithCredit(): Promise<string>;
  /** Off-session $2 charge. null when the card cannot be charged. */
  charge(idempotencyKey: string): Promise<{ paymentIntentId: string } | null>;
  publishPaid(paymentIntentId: string): Promise<string>;
  /** Refunds a charge whose flyer could not be saved. */
  refund(paymentIntentId: string): Promise<void>;
  insertExempt(): Promise<string>;
}

export const FLYER_CARD_FAILED =
  'The card on file could not be charged $2. This flyer was not published. Update your card in Plan, then try again.';
export const FLYER_SAVE_FAILED = 'That flyer did not publish. Any charge was refunded. Try again shortly.';

export type PublishFlyerResult =
  | { ok: true; pageId: string; charged: FlyerChargeKind | 'exempt'; freeLeft: number }
  | { ok: false; error: string };

/**
 * Publishes one flyer. A card is charged only after the free flyers for this
 * NMLS ID are used. A charge whose flyer fails to save is refunded.
 */
export async function publishFlyer(
  input: { exempt: boolean; attemptKey: string },
  deps: PublishFlyerDeps,
): Promise<PublishFlyerResult> {
  if (input.exempt) {
    return { ok: true, pageId: await deps.insertExempt(), charged: 'exempt', freeLeft: FREE_FLYERS_PER_NMLS };
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const usage = await deps.usage();
    const kind = flyerChargeFor(usage);
    if (kind === 'free') {
      try {
        const pageId = await deps.publishFree();
        return { ok: true, pageId, charged: 'free', freeLeft: freeFlyersLeft(usage.freeUsed + 1) };
      } catch (error) {
        if (error instanceof FlyerQuotaChangedError) continue;
        throw error;
      }
    }
    if (kind === 'credit') {
      try {
        const pageId = await deps.publishWithCredit();
        return { ok: true, pageId, charged: 'credit', freeLeft: 0 };
      } catch (error) {
        if (error instanceof FlyerQuotaChangedError) continue;
        throw error;
      }
    }
    const charge = await deps.charge(input.attemptKey);
    if (!charge) return { ok: false, error: FLYER_CARD_FAILED };
    try {
      const pageId = await deps.publishPaid(charge.paymentIntentId);
      return { ok: true, pageId, charged: 'card', freeLeft: 0 };
    } catch {
      await deps.refund(charge.paymentIntentId);
      return { ok: false, error: FLYER_SAVE_FAILED };
    }
  }
  return { ok: false, error: FLYER_SAVE_FAILED };
}
