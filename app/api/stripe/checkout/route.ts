import { NextResponse } from 'next/server';
import { blockWhileActing } from '@/lib/admin/acting';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { editorPicksFromList } from '@/lib/lo/editor';
import { loAuthRedirectOrigin } from '@/lib/lo/auth/redirectOrigin';
import { checkoutErrorLogFields, startLoCheckout } from '@/lib/stripe/checkout';
import { getStripe } from '@/lib/stripe/client';
import { readStripePriceCatalog, stripeCheckoutConfigured } from '@/lib/stripe/env';
import { loNmlsVerified } from '@/lib/lo/profile';
import { replaceEntitledPicks } from '@/lib/stripe/ledger';
import { selectionFromBody } from '@/lib/stripe/plan';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'Billing is not available right now. Try again shortly.';

export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const blocked = await blockWhileActing(session.user, 'checkout');
  if (blocked) return blocked;
  const body = await readJsonObject(request, 16_000);
  if (!body || !Array.isArray(body.calculators)) {
    return NextResponse.json({ ok: false, error: 'Choose a plan and try again.' }, { status: 400 });
  }
  if (body.auto_renewal_agreed !== true) {
    return NextResponse.json({ ok: false, error: 'Check the automatic renewal terms to continue.' }, { status: 400 });
  }
  const parsedPicks = editorPicksFromList(body.calculators);
  if (!parsedPicks.ok) return NextResponse.json({ ok: false, error: parsedPicks.error }, { status: 400 });
  const plan = selectionFromBody(body, parsedPicks.picks.length);
  if (!plan) return NextResponse.json({ ok: false, error: 'Choose a plan and try again.' }, { status: 400 });
  if (!stripeCheckoutConfigured()) {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
  const stripe = getStripe();
  const catalog = readStripePriceCatalog();
  const service = createServiceRoleClient();
  if (!stripe || !catalog || !service) {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, email, nmls_manually_verified, nmls_verified_id, individual_nmls_id, billing_exempt, subscription_status')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;

    let customerId: string | null = null;
    let subscriptionId: string | null = null;
    if (profile) {
      const billing = await service
        .from('lo_billing')
        .select('stripe_customer_id, stripe_subscription_id')
        .eq('profile_id', profile.id)
        .maybeSingle();
      if (billing.error) throw billing.error;
      customerId = billing.data?.stripe_customer_id ?? null;
      subscriptionId = billing.data?.stripe_subscription_id ?? null;
    }

    const slugs = parsedPicks.picks.map((pick) => pick.calculator_slug);
    const result = await startLoCheckout({
      userId: session.user.id,
      profile: profile
        ? {
            id: profile.id,
            email: profile.email ?? session.user.email,
            nmls_verified: loNmlsVerified(profile),
            billing_exempt: profile.billing_exempt,
            subscription_status: profile.subscription_status,
          }
        : null,
      customerId,
      subscriptionId,
      catalog,
      origin: loAuthRedirectOrigin(request),
      plan,
      calculatorSlugs: slugs,
      createSession: async (params) => {
        const created = await stripe.checkout.sessions.create(params);
        return { url: created.url };
      },
      loadSubscriptionItems: async (id) => {
        const subscription = await stripe.subscriptions.retrieve(id);
        return subscription.items.data.flatMap((item) => {
          const priceId = typeof item.price === 'string' ? item.price : item.price?.id;
          if (!item.id || !priceId) return [];
          return [{ id: item.id, priceId, quantity: item.quantity ?? 1 }];
        });
      },
      updateSubscription: async (id, params) => {
        await stripe.subscriptions.update(id, params);
      },
      ensureFlexibleBilling: async (id) => {
        const current = await stripe.subscriptions.retrieve(id);
        if (current.billing_mode?.type === 'flexible') return;
        await stripe.subscriptions.migrate(id, { billing_mode: { type: 'flexible' } });
      },
    });
    if (result.body.ok && 'updated' in result.body && result.body.updated && profile) {
      const saved = await service
        .from('lo_billing')
        .update({
          billing_period: plan.billing,
          calculator_addon: plan.addon,
          extra_calculator_qty: plan.extraQuantity,
          remove_branding: plan.removeBranding,
        })
        .eq('profile_id', profile.id);
      if (saved.error) throw saved.error;
      const picks = await replaceEntitledPicks(service, profile.id, slugs, plan);
      return NextResponse.json({ ...result.body, picks }, { status: result.status });
    }
    return NextResponse.json(result.body, { status: result.status });
  } catch (failure) {
    console.error('[stripe-checkout]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
