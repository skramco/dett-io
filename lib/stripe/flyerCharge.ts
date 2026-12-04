import type Stripe from 'stripe';
import { PAGE_COST_CENTS } from '@/lib/lo/editorPlan';

/**
 * Off-session $2 charge for one property flyer, after the free flyers for
 * the NMLS ID are used. Card data stays at Stripe. Only a succeeded
 * PaymentIntent counts; anything else means the flyer does not publish.
 */
export async function chargeFlyer(input: {
  stripe: Pick<Stripe, 'paymentIntents'>;
  customerId: string;
  paymentMethodId: string;
  profileId: string;
  nmlsId: string;
  idempotencyKey: string;
}): Promise<{ paymentIntentId: string } | null> {
  try {
    const intent = await input.stripe.paymentIntents.create(
      {
        amount: PAGE_COST_CENTS,
        currency: 'usd',
        customer: input.customerId,
        payment_method: input.paymentMethodId,
        off_session: true,
        confirm: true,
        description: 'Dett.io property flyer (45 days)',
        metadata: { profile_id: input.profileId, nmls_id: input.nmlsId, reason: 'flyer' },
      },
      { idempotencyKey: input.idempotencyKey },
    );
    if (intent.status !== 'succeeded') return null;
    return { paymentIntentId: intent.id };
  } catch {
    return null;
  }
}

/** Refunds a flyer charge whose flyer could not be saved. Never throws. */
export async function refundFlyerCharge(stripe: Pick<Stripe, 'refunds'>, paymentIntentId: string): Promise<boolean> {
  try {
    await stripe.refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey: `refund-${paymentIntentId}` });
    return true;
  } catch {
    console.error('[flyer] refund failed', paymentIntentId);
    return false;
  }
}
