import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { flyerToJson, sanitizeFlyer } from '@/lib/lo/flyer';
import { publishFlyer } from '@/lib/lo/flyerPricing';
import { loHasFeature, loPlanTier, UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { getStripe } from '@/lib/stripe/client';
import { checkoutErrorLogFields } from '@/lib/stripe/checkout';
import { chargeFlyer, refundFlyerCharge } from '@/lib/stripe/flyerCharge';
import { freeFlyersUsed, insertExemptPropertyPage, loCreditBalanceCents, publishFlyerRow } from '@/lib/stripe/ledger';
import { sendFlyerReceipt } from '@/lib/stripe/receipt';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';
const ATTEMPT_ID = /^[A-Za-z0-9-]{8,64}$/;

/**
 * Publishes one property flyer. Server-enforced rules (ENG-676):
 * paid plan (or a sample page), a verified NMLS ID, the first 2 flyers free
 * per NMLS ID across every account, then $2 each. The database function
 * lo_publish_flyer() checks the same rules again under a lock.
 */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const record =
    body && typeof body === 'object' ? (body as { flyer?: unknown; respaAttested?: unknown; attemptId?: unknown }) : {};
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
  const attemptId =
    typeof record.attemptId === 'string' && ATTEMPT_ID.test(record.attemptId) ? record.attemptId : randomUUID();
  const flyerJson = flyerToJson(flyer) as Json;
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, email, billing_exempt, subscription_status, slug, published, nmls_verified_id')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const tier = loPlanTier(profile);
    if (!loHasFeature(tier, 'flyers')) {
      return NextResponse.json({ ok: false, error: UPGRADE_PROMPTS.flyers, upgrade: true }, { status: 403 });
    }
    if (profile.published !== true) {
      return NextResponse.json({ ok: false, error: 'Publish your loan officer page first. Flyers live under it.' }, { status: 400 });
    }
    const exempt = tier === 'exempt';
    const nmlsId = profile.nmls_verified_id;
    if (!exempt && !nmlsId) {
      return NextResponse.json(
        { ok: false, error: 'Flyers publish after your NMLS ID is verified. Run the NMLS check in Profile.' },
        { status: 400 },
      );
    }

    const stripe = getStripe();
    const billing = exempt
      ? null
      : await service
          .from('lo_billing')
          .select('stripe_customer_id, stripe_payment_method_id')
          .eq('profile_id', profile.id)
          .maybeSingle();
    if (billing?.error) throw billing.error;

    const result = await publishFlyer(
      { exempt, attemptKey: `flyer-${profile.id}-${attemptId}` },
      {
        usage: async () => ({
          freeUsed: await freeFlyersUsed(service, nmlsId!),
          legacyCreditCents: await loCreditBalanceCents(service, profile.id),
        }),
        publishFree: () => publishFlyerRow(service, { profileId: profile.id, flyer: flyerJson, kind: 'free' }),
        publishWithCredit: () => publishFlyerRow(service, { profileId: profile.id, flyer: flyerJson, kind: 'credit' }),
        charge: async (idempotencyKey) => {
          const customerId = billing?.data?.stripe_customer_id;
          const paymentMethodId = billing?.data?.stripe_payment_method_id;
          if (!stripe || !customerId || !paymentMethodId) return null;
          return chargeFlyer({ stripe, customerId, paymentMethodId, profileId: profile.id, nmlsId: nmlsId!, idempotencyKey });
        },
        publishPaid: (paymentIntentId) =>
          publishFlyerRow(service, { profileId: profile.id, flyer: flyerJson, kind: 'card', paymentRef: paymentIntentId }),
        refund: async (paymentIntentId) => {
          if (stripe) await refundFlyerCharge(stripe, paymentIntentId);
        },
        insertExempt: () => insertExemptPropertyPage(service, profile.id, new Date(), flyerJson),
      },
    );
    if (!result.ok) return NextResponse.json(result, { status: 400 });

    if (result.charged === 'card') {
      const email = profile.email ?? session.user.email;
      if (email) {
        try {
          await sendFlyerReceipt({ to: email, address: flyer.address, apiKey: process.env.RESEND_API_KEY ?? null });
        } catch {
          // The charge and the flyer stand. A missing receipt does not unpublish.
        }
      }
    }
    return NextResponse.json({
      ok: true,
      pageId: result.pageId,
      charged: result.charged,
      freeLeft: result.freeLeft,
      path: `/lo/${profile.slug}/p/${result.pageId}`,
    });
  } catch (failure) {
    console.error('[property-page]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
