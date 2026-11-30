import { NextResponse } from 'next/server';
import { loAuthRedirectOrigin } from '@/lib/lo/auth/redirectOrigin';
import { checkoutErrorLogFields, startLoCheckout } from '@/lib/stripe/checkout';
import { getStripe } from '@/lib/stripe/client';
import { readStripePriceId, stripeCheckoutConfigured } from '@/lib/stripe/env';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'Billing is not available right now. Try again shortly.';

export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  if (!stripeCheckoutConfigured()) {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
  const stripe = getStripe();
  const priceId = readStripePriceId();
  if (!stripe || !priceId) {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, email, nmls_manually_verified, billing_exempt, subscription_status')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;

    let customerId: string | null = null;
    if (profile) {
      const billing = await session.supabase
        .from('lo_billing')
        .select('stripe_customer_id')
        .eq('profile_id', profile.id)
        .maybeSingle();
      if (!billing.error) customerId = billing.data?.stripe_customer_id ?? null;
    }

    const result = await startLoCheckout({
      userId: session.user.id,
      profile: profile
        ? {
            id: profile.id,
            email: profile.email ?? session.user.email,
            nmls_manually_verified: profile.nmls_manually_verified,
            billing_exempt: profile.billing_exempt,
            subscription_status: profile.subscription_status,
          }
        : null,
      customerId,
      priceId,
      origin: loAuthRedirectOrigin(request),
      createSession: async (params) => {
        const created = await stripe.checkout.sessions.create(params);
        return { url: created.url };
      },
    });
    return NextResponse.json(result.body, { status: result.status });
  } catch (failure) {
    // Profile lookup and Stripe failures both land here. Log type, code,
    // status, and message only — never the key, headers, params, or email.
    console.error('[stripe-checkout]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
