import type Stripe from 'stripe';
import { TOP_UP_AMOUNT_CENTS } from '@/lib/lo/editorPlan';

export interface TopUpCharge {
  paymentIntentId: string;
}

/**
 * Off-session charge for the credit pack. Card data stays at Stripe.
 * A succeeded PaymentIntent is returned. Anything else is a failed top-up.
 */
export async function chargeCreditTopUp(input: {
  stripe: Pick<Stripe, 'paymentIntents'>;
  customerId: string;
  paymentMethodId: string;
  profileId: string;
  idempotencyKey: string;
  retrievePending?: (paymentIntentId: string) => Promise<{ id: string; status: string } | null>;
  pendingIntentId?: string | null;
}): Promise<TopUpCharge | null> {
  if (input.pendingIntentId && input.retrievePending) {
    const pending = await input.retrievePending(input.pendingIntentId);
    if (pending?.status === 'succeeded') return { paymentIntentId: pending.id };
    if (pending?.status === 'processing') return null;
  }
  try {
    const intent = await input.stripe.paymentIntents.create(
      {
        amount: TOP_UP_AMOUNT_CENTS,
        currency: 'usd',
        customer: input.customerId,
        payment_method: input.paymentMethodId,
        off_session: true,
        confirm: true,
        description: 'Dett.io property page credits',
        metadata: { profile_id: input.profileId, reason: 'top_up' },
      },
      { idempotencyKey: input.idempotencyKey },
    );
    if (intent.status !== 'succeeded') return null;
    return { paymentIntentId: intent.id };
  } catch {
    return null;
  }
}
