import { NextResponse } from 'next/server';
import { blockWhileActing } from '@/lib/admin/acting';
import { flyerToJson, sanitizeFlyer } from '@/lib/lo/flyer';
import { publishFlyer } from '@/lib/lo/flyerPricing';
import { loHasFeature, loPlanTier, UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { loPropertyPagePath } from '@/lib/lo/publicUrls';
import { checkoutErrorLogFields } from '@/lib/stripe/checkout';
import { freeFlyersUsed, insertExemptPropertyPage, loCreditBalanceCents, publishFlyerRow } from '@/lib/stripe/ledger';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';

/**
 * Publishes one property flyer. Server-enforced rules (ENG-676):
 * an approved NMLS ID, the first 2 flyers free per NMLS ID across every
 * account on any plan, then $2 each from bought credit on the paid plan
 * only. A plan that ended gets none. No card
 * is charged here. The database function
 * lo_publish_flyer() checks the same rules again under a lock.
 */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const blocked = await blockWhileActing(session.user, 'flyer_publish');
  if (blocked) return blocked;

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const record =
    body && typeof body === 'object' ? (body as { flyer?: unknown; respaAttested?: unknown }) : {};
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
      .select('id, billing_exempt, subscription_status, free_plan_chosen, slug, published, nmls_verified_id')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const tier = loPlanTier(profile);
    // The free plan gets its 2 free flyers. More need the paid plan.
    if (tier === 'lapsed') {
      return NextResponse.json({ ok: false, error: UPGRADE_PROMPTS.flyers, upgrade: true }, { status: 403 });
    }
    const creditAllowed = loHasFeature(tier, 'flyers');
    if (profile.published !== true) {
      return NextResponse.json({ ok: false, error: 'Publish your loan officer page first. Flyers live under it.' }, { status: 400 });
    }
    const exempt = tier === 'exempt';
    const nmlsId = profile.nmls_verified_id;
    if (!exempt && !nmlsId) {
      return NextResponse.json(
        { ok: false, error: 'Flyers publish after Dett.io approves your NMLS ID. It is pending authorization.' },
        { status: 400 },
      );
    }

    const result = await publishFlyer(
      { exempt, creditAllowed },
      {
        usage: async () => ({
          freeUsed: await freeFlyersUsed(service, nmlsId!),
          creditCents: await loCreditBalanceCents(service, profile.id),
        }),
        publishFree: () => publishFlyerRow(service, { profileId: profile.id, flyer: flyerJson, kind: 'free' }),
        publishWithCredit: () => publishFlyerRow(service, { profileId: profile.id, flyer: flyerJson, kind: 'credit' }),
        insertExempt: () => insertExemptPropertyPage(service, profile.id, new Date(), flyerJson),
      },
    );
    if (!result.ok) {
      return NextResponse.json(result, { status: result.upgrade ? 403 : result.needsCredits ? 402 : 400 });
    }

    return NextResponse.json({
      ok: true,
      pageId: result.pageId,
      charged: result.charged,
      freeLeft: result.freeLeft,
      path: loPropertyPagePath(profile.slug, result.pageId, flyer),
    });
  } catch (failure) {
    console.error('[property-page]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
