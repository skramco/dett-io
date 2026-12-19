import { NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin/admin';
import { writeAdminAudit } from '@/lib/admin/acting';
import { stripeCancelAlreadyDone, subscriptionNeedsCancel } from '@/lib/admin/deleteLo';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { getStripe } from '@/lib/stripe/client';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Admin only: delete an LO. Cancels a live Stripe subscription now (no refund),
 * then soft-deletes the page and its flyers. Logged in lo_admin_audit.
 */
export async function POST(request: Request) {
  const session = await getRealLoSessionUser();
  if (!session || !isAdminEmail(session.user.email)) return NextResponse.json({ ok: false }, { status: 404 });
  const adminEmail = session.user.email!;
  const body = await readJsonObject(request);
  const profileId = typeof body?.profile_id === 'string' && UUID.test(body.profile_id) ? body.profile_id : null;
  if (!profileId) return NextResponse.json({ ok: false, error: 'Choose a page.' }, { status: 400 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: 'The service role key is not set.' }, { status: 503 });

  const [profile, billing] = await Promise.all([
    service.from('lo_profiles').select('id, slug, deleted_at').eq('id', profileId).maybeSingle(),
    service.from('lo_billing').select('stripe_subscription_id, status').eq('profile_id', profileId).maybeSingle(),
  ]);
  if (profile.error) {
    const missing = profile.error.code === '42703';
    return NextResponse.json(
      { ok: false, error: missing ? 'Delete is not set up yet. Paste lib/supabase/lo-delete.sql in Supabase.' : 'Could not read that page.' },
      { status: 503 },
    );
  }
  if (!profile.data || profile.data.deleted_at) return NextResponse.json({ ok: false, error: 'That page does not exist.' }, { status: 404 });
  if (billing.error) return NextResponse.json({ ok: false, error: 'Could not read billing for that page.' }, { status: 503 });

  let stripeNote = 'no live subscription';
  const subscriptionId = billing.data?.stripe_subscription_id ?? null;
  if (subscriptionId && subscriptionNeedsCancel(billing.data)) {
    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ ok: false, error: 'Stripe is not set up, so the subscription could not be canceled. Nothing was deleted.' }, { status: 503 });
    }
    try {
      await stripe.subscriptions.cancel(subscriptionId, { prorate: false, invoice_now: false });
      stripeNote = `canceled ${subscriptionId}`;
    } catch (failure) {
      if (!stripeCancelAlreadyDone(failure)) {
        console.error('[admin-delete-lo] stripe cancel failed', subscriptionId);
        return NextResponse.json(
          { ok: false, error: 'Stripe would not cancel the subscription, so nothing was deleted. Try again or cancel it in Stripe first.' },
          { status: 502 },
        );
      }
      stripeNote = `${subscriptionId} was already canceled`;
    }
  }

  const deleted = await service.rpc('lo_admin_delete_profile', { target_id: profileId, admin_email: adminEmail });
  if (deleted.error) {
    console.error('[admin-delete-lo] delete failed', deleted.error.code);
    const missing = deleted.error.code === 'PGRST202' || deleted.error.code === '42883';
    return NextResponse.json(
      {
        ok: false,
        error: missing
          ? 'Delete is not set up yet. Paste lib/supabase/lo-delete.sql in Supabase.'
          : 'The delete did not save.' + (stripeNote.startsWith('canceled') ? ' The Stripe subscription was already canceled.' : ''),
      },
      { status: 503 },
    );
  }
  if (!deleted.data) return NextResponse.json({ ok: false, error: 'That page does not exist.' }, { status: 404 });

  await writeAdminAudit({ adminEmail, profileId, action: 'delete_lo', detail: `/lo/${deleted.data}; Stripe: ${stripeNote}` });
  return NextResponse.json({ ok: true, slug: deleted.data, stripe: stripeNote });
}
