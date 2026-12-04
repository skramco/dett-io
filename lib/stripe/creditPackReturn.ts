import { getStripe } from '@/lib/stripe/client';
import { creditPackGrantFromSession } from '@/lib/stripe/creditPack';
import { grantCreditPack, recordPayment } from '@/lib/stripe/ledger';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

const CHECKOUT_SESSION_ID = /^cs_[A-Za-z0-9_]+$/;

/**
 * Adds a paid credit pack when the LO returns from Checkout, so the balance
 * does not wait on the webhook. Idempotent with the webhook (same Session
 * id). Failures stay quiet; the signed webhook still grants the credit.
 */
export async function confirmCreditPackReturn(userId: string, profileId: string, sessionId: string): Promise<boolean> {
  try {
    if (!CHECKOUT_SESSION_ID.test(sessionId)) return false;
    const stripe = getStripe();
    const service = createServiceRoleClient();
    if (!stripe || !service) return false;
    const grant = creditPackGrantFromSession(await stripe.checkout.sessions.retrieve(sessionId));
    if (!grant || grant.profileId !== profileId || (grant.ownerUserId && grant.ownerUserId !== userId)) return false;
    await grantCreditPack(service, { profileId, sessionId: grant.sessionId, amountCents: grant.amountCents });
    await recordPayment(service, {
      profileId,
      stripeRef: grant.sessionId,
      kind: 'credit_pack',
      amountCents: grant.amountCents,
      currency: grant.currency,
      paidAt: grant.paidAt,
    });
    return true;
  } catch {
    return false;
  }
}
