import { NextResponse } from 'next/server';
import { flyerToJson, sanitizeFlyer } from '@/lib/lo/flyer';
import { publishPropertyPage } from '@/lib/lo/publishPropertyPage';
import { loSubscriptionAllowsPublish } from '@/lib/lo/profile';
import { getStripe } from '@/lib/stripe/client';
import { checkoutErrorLogFields } from '@/lib/stripe/checkout';
import {
  claimTopUp,
  debitPropertyPage,
  grantTopUpCredit,
  insertExemptPropertyPage,
  loCreditBalanceCents,
  markTopUpFailed,
  releaseTopUp,
  setPendingTopUpIntent,
} from '@/lib/stripe/ledger';
import { sendCreditTopUpReceipt } from '@/lib/stripe/receipt';
import { chargeCreditTopUp } from '@/lib/stripe/topUp';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';

export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const record = body && typeof body === 'object' ? (body as { flyer?: unknown; respaAttested?: unknown }) : {};
  const flyer = sanitizeFlyer(record.flyer);
  if (!flyer) {
    return NextResponse.json({ ok: false, error: 'Add the property address before publishing.' }, { status: 400 });
  }
  if (flyer.listPrice === null) {
    return NextResponse.json({ ok: false, error: 'Add the list price. The flyer calculators start from it.' }, { status: 400 });
  }
  if (flyer.realtor && record.respaAttested !== true) {
    return NextResponse.json(
      { ok: false, error: 'Confirm the co-marketing statement to publish a co-branded flyer.' },
      { status: 400 },
    );
  }
  const flyerJson = flyerToJson(flyer) as Json;
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, email, billing_exempt, subscription_status, slug')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const exempt = profile.billing_exempt === true;
    if (!exempt && !loSubscriptionAllowsPublish({ billing_exempt: false, subscription_status: profile.subscription_status })) {
      return NextResponse.json(
        { ok: false, error: 'Property flyers publish after the subscription is active.' },
        { status: 400 },
      );
    }

    const billing = exempt
      ? null
      : await service
          .from('lo_billing')
          .select('auto_top_up, stripe_customer_id, stripe_payment_method_id, pending_top_up_intent')
          .eq('profile_id', profile.id)
          .maybeSingle();
    if (billing?.error) throw billing.error;

    const balanceCents = exempt ? 0 : await loCreditBalanceCents(service, profile.id);
    const stripe = getStripe();
    const result = await publishPropertyPage(
      {
        exempt,
        balanceCents,
        autoTopUp: billing?.data?.auto_top_up !== false,
        attemptKey: `${profile.id}-${balanceCents}-${Date.now()}`,
      },
      {
        claimTopUp: () => claimTopUp(service, profile.id),
        releaseTopUp: () => releaseTopUp(service, profile.id),
        chargeTopUp: async (idempotencyKey) => {
          const customerId = billing?.data?.stripe_customer_id;
          const paymentMethodId = billing?.data?.stripe_payment_method_id;
          if (!stripe || !customerId || !paymentMethodId) return null;
          const charged = await chargeCreditTopUp({
            stripe,
            customerId,
            paymentMethodId,
            profileId: profile.id,
            idempotencyKey,
            pendingIntentId: billing?.data?.pending_top_up_intent,
            retrievePending: async (id) => {
              const intent = await stripe.paymentIntents.retrieve(id);
              return { id: intent.id, status: intent.status };
            },
          });
          if (charged) await setPendingTopUpIntent(service, profile.id, charged.paymentIntentId);
          return charged;
        },
        grantTopUp: async (paymentIntentId) => {
          await grantTopUpCredit(service, profile.id, paymentIntentId);
          await setPendingTopUpIntent(service, profile.id, null);
        },
        markTopUpFailed: () => markTopUpFailed(service, profile.id),
        clearTopUpFailed: () => setPendingTopUpIntent(service, profile.id, null),
        debit: () => debitPropertyPage(service, profile.id, flyerJson),
        insertExempt: () => insertExemptPropertyPage(service, profile.id, new Date(), flyerJson),
        sendReceipt: async () => {
          const email = profile.email ?? session.user.email;
          if (!email) return;
          await sendCreditTopUpReceipt({ to: email, apiKey: process.env.RESEND_API_KEY ?? null });
        },
      },
    );
    if (!result.ok) return NextResponse.json(result, { status: 400 });
    return NextResponse.json({
      ok: true,
      pageId: result.pageId,
      path: `/lo/${profile.slug}/p/${result.pageId}`,
    });
  } catch (failure) {
    console.error('[property-page]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
