import type Stripe from 'stripe';
import { loSubscriptionAllowsPublish } from '@/lib/lo/profile';

const UNAVAILABLE = 'Billing is not available right now. Try again shortly.';
const PRICE_ID = /^price_[A-Za-z0-9]+$/;

export interface LoCheckoutProfile {
  id: string;
  email: string | null;
  nmls_manually_verified: boolean;
  billing_exempt: boolean;
  subscription_status: string | null;
}

export function loCheckoutSessionParams(input: {
  profileId: string;
  ownerUserId: string;
  email: string | null;
  customerId: string | null;
  priceId: string;
  origin: string;
}): Stripe.Checkout.SessionCreateParams {
  const metadata = {
    profile_id: input.profileId,
    owner_user_id: input.ownerUserId,
  };
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'subscription',
    client_reference_id: input.profileId,
    line_items: [{ price: input.priceId, quantity: 1 }],
    success_url: `${input.origin}/lo/edit?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/lo/edit?checkout=cancel`,
    metadata,
    subscription_data: { metadata },
  };
  if (input.customerId) params.customer = input.customerId;
  else if (input.email) params.customer_email = input.email;
  return params;
}

export async function startLoCheckout(input: {
  userId: string;
  profile: LoCheckoutProfile | null;
  customerId: string | null;
  priceId: string | null;
  origin: string;
  createSession: (params: Stripe.Checkout.SessionCreateParams) => Promise<{ url: string | null }>;
}): Promise<
  | { status: 503; body: { ok: false; error: string } }
  | { status: 404; body: { ok: false; error: string } }
  | { status: 400; body: { ok: false; error: string } }
  | { status: 200; body: { ok: true; url: string } | { ok: true; alreadyActive: true } }
> {
  if (!input.priceId || !PRICE_ID.test(input.priceId)) {
    return { status: 503, body: { ok: false, error: UNAVAILABLE } };
  }
  if (!input.profile) {
    return { status: 404, body: { ok: false, error: 'Claim a page before starting checkout.' } };
  }
  if (input.profile.billing_exempt) {
    return { status: 400, body: { ok: false, error: 'This page does not need a subscription.' } };
  }
  if (!input.profile.nmls_manually_verified) {
    return { status: 400, body: { ok: false, error: 'Checkout opens after NMLS review is verified.' } };
  }
  if (
    loSubscriptionAllowsPublish({
      billing_exempt: false,
      subscription_status: input.profile.subscription_status,
    })
  ) {
    return { status: 200, body: { ok: true, alreadyActive: true } };
  }
  const session = await input.createSession(
    loCheckoutSessionParams({
      profileId: input.profile.id,
      ownerUserId: input.userId,
      email: input.profile.email,
      customerId: input.customerId,
      priceId: input.priceId,
      origin: input.origin,
    }),
  );
  if (!session.url || !session.url.startsWith('https://')) {
    return { status: 503, body: { ok: false, error: UNAVAILABLE } };
  }
  return { status: 200, body: { ok: true, url: session.url } };
}

const CHECKOUT_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CHECKOUT_SECRET = /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]+\b/g;

/**
 * Fields safe to log from a Stripe error or a Supabase profile-lookup error.
 * Omits headers, request params, and the raw error object.
 */
export function checkoutErrorLogFields(error: unknown): {
  type: string | null;
  code: string | null;
  statusCode: number | null;
  message: string;
} {
  const record = typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : null;
  const raw = typeof record?.message === 'string' && record.message.trim() ? record.message.trim() : 'checkout failed';
  const message = raw.replace(CHECKOUT_EMAIL, '[redacted]').replace(CHECKOUT_SECRET, '[redacted]').slice(0, 300);
  return {
    type: typeof record?.type === 'string' ? record.type : null,
    code: typeof record?.code === 'string' ? record.code : null,
    statusCode: typeof record?.statusCode === 'number' ? record.statusCode : null,
    message,
  };
}
