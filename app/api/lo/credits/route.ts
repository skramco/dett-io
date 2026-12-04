import { NextResponse } from 'next/server';
import { blockWhileActing } from '@/lib/admin/acting';
import { loAuthRedirectOrigin } from '@/lib/lo/auth/redirectOrigin';
import { loHasFeature, loPlanTier, UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { checkoutErrorLogFields } from '@/lib/stripe/checkout';
import { getStripe } from '@/lib/stripe/client';
import { creditPackSessionParams } from '@/lib/stripe/creditPack';
import { readCreditPackPrice } from '@/lib/stripe/env';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'Buying credits is not available right now. Try again shortly.';

/** Opens Stripe Checkout for one flyer credit pack. Paid plans only. */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const blocked = await blockWhileActing(session.user, 'credit_pack');
  if (blocked) return blocked;
  const stripe = getStripe();
  const priceId = readCreditPackPrice();
  const service = createServiceRoleClient();
  if (!stripe || !priceId || !service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, email, billing_exempt, subscription_status, free_plan_chosen')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });
    const tier = loPlanTier(profile);
    if (tier === 'exempt') {
      return NextResponse.json({ ok: false, error: 'Sample pages do not need credits.' }, { status: 400 });
    }
    if (!loHasFeature(tier, 'flyers')) {
      return NextResponse.json({ ok: false, error: UPGRADE_PROMPTS.flyers, upgrade: true }, { status: 403 });
    }
    const billing = await service
      .from('lo_billing')
      .select('stripe_customer_id')
      .eq('profile_id', profile.id)
      .maybeSingle();
    if (billing.error) throw billing.error;

    const created = await stripe.checkout.sessions.create(
      creditPackSessionParams({
        profileId: profile.id,
        ownerUserId: session.user.id,
        email: profile.email ?? session.user.email,
        customerId: billing.data?.stripe_customer_id ?? null,
        origin: loAuthRedirectOrigin(request),
        priceId,
      }),
    );
    if (!created.url) throw new Error('checkout url missing');
    return NextResponse.json({ ok: true, url: created.url });
  } catch (failure) {
    console.error('[credit-pack]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
