import type Stripe from 'stripe';
import type { ResolvedLoPlan } from '@/lib/lo/editorPlan';
import { loSubscriptionAllowsPublish } from '@/lib/lo/profile';
import type { StripePriceCatalog } from '@/lib/stripe/env';
import {
  checkoutLineItems,
  needsFlexibleBilling,
  planMetadata,
  STRIPE_PRORATION_BEHAVIOR,
  subscriptionItemChanges,
  type ExistingSubscriptionItem,
} from '@/lib/stripe/plan';

const UNAVAILABLE = 'Billing is not available right now. Try again shortly.';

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
  origin: string;
  plan: ResolvedLoPlan;
  catalog: StripePriceCatalog;
  calculatorSlugs: readonly string[];
  includeOpeningCredit: boolean;
}): Stripe.Checkout.SessionCreateParams {
  const metadata = {
    profile_id: input.profileId,
    owner_user_id: input.ownerUserId,
    credit_pack: input.includeOpeningCredit ? 'opening' : 'none',
    ...planMetadata(input.plan, input.calculatorSlugs),
  };
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'subscription',
    client_reference_id: input.profileId,
    line_items: checkoutLineItems(input.plan, input.catalog, input.includeOpeningCredit),
    success_url: `${input.origin}/lo/edit?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/lo/edit?checkout=cancel`,
    metadata,
    payment_method_collection: 'always',
    subscription_data: {
      metadata,
      ...(needsFlexibleBilling(input.plan) ? { billing_mode: { type: 'flexible' } } : {}),
    },
  };
  if (input.customerId) params.customer = input.customerId;
  else if (input.email) params.customer_email = input.email;
  return params;
}

export function loSubscriptionUpdateParams(input: {
  plan: ResolvedLoPlan;
  catalog: StripePriceCatalog;
  existingItems: readonly ExistingSubscriptionItem[];
  calculatorSlugs: readonly string[];
  profileId: string;
  ownerUserId: string;
}): Stripe.SubscriptionUpdateParams {
  const desired = checkoutLineItems(input.plan, input.catalog, false).map((item) => ({
    priceId: item.price ?? '',
    quantity: item.quantity ?? 1,
  }));
  const items = subscriptionItemChanges(input.existingItems, desired);
  const metadata = {
    profile_id: input.profileId,
    owner_user_id: input.ownerUserId,
    ...planMetadata(input.plan, input.calculatorSlugs),
  };
  const params: Stripe.SubscriptionUpdateParams = { metadata };
  if (items.length > 0) {
    params.items = items;
    params.proration_behavior = STRIPE_PRORATION_BEHAVIOR;
  }
  return params;
}

export async function startLoCheckout(input: {
  userId: string;
  profile: LoCheckoutProfile | null;
  customerId: string | null;
  subscriptionId: string | null;
  catalog: StripePriceCatalog | null;
  origin: string;
  plan: ResolvedLoPlan | null;
  calculatorSlugs: readonly string[];
  includeOpeningCredit: boolean;
  createSession: (params: Stripe.Checkout.SessionCreateParams) => Promise<{ url: string | null }>;
  updateSubscription?: (subscriptionId: string, params: Stripe.SubscriptionUpdateParams) => Promise<void>;
  loadSubscriptionItems?: (subscriptionId: string) => Promise<ExistingSubscriptionItem[]>;
  /** Stripe migrate. Needed when an annual base is combined with monthly add-ons. */
  ensureFlexibleBilling?: (subscriptionId: string) => Promise<void>;
}): Promise<
  | { status: 503; body: { ok: false; error: string } }
  | { status: 404; body: { ok: false; error: string } }
  | { status: 400; body: { ok: false; error: string } }
  | { status: 200; body: { ok: true; url: string } | { ok: true; updated: true } }
> {
  if (!input.catalog || !input.plan) {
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
  const active = loSubscriptionAllowsPublish({
    billing_exempt: false,
    subscription_status: input.profile.subscription_status,
  });
  if (active) {
    if (!input.subscriptionId || !input.updateSubscription || !input.loadSubscriptionItems) {
      return { status: 503, body: { ok: false, error: UNAVAILABLE } };
    }
    const existingItems = await input.loadSubscriptionItems(input.subscriptionId);
    if (needsFlexibleBilling(input.plan)) {
      if (!input.ensureFlexibleBilling) return { status: 503, body: { ok: false, error: UNAVAILABLE } };
      await input.ensureFlexibleBilling(input.subscriptionId);
    }
    await input.updateSubscription(
      input.subscriptionId,
      loSubscriptionUpdateParams({
        plan: input.plan,
        catalog: input.catalog,
        existingItems,
        calculatorSlugs: input.calculatorSlugs,
        profileId: input.profile.id,
        ownerUserId: input.userId,
      }),
    );
    return { status: 200, body: { ok: true, updated: true } };
  }
  const session = await input.createSession(
    loCheckoutSessionParams({
      profileId: input.profile.id,
      ownerUserId: input.userId,
      email: input.profile.email,
      customerId: input.customerId,
      origin: input.origin,
      plan: input.plan,
      catalog: input.catalog,
      calculatorSlugs: input.calculatorSlugs,
      includeOpeningCredit: input.includeOpeningCredit,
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
