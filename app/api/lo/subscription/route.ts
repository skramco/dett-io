import { NextResponse } from 'next/server';
import { blockWhileActing } from '@/lib/admin/acting';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { parseSubscriptionAction, planSubscriptionChange } from '@/lib/lo/subscriptionChange';
import { loPlanTier } from '@/lib/lo/tier';
import { applySubscriptionSnapshot, snapshotFromSubscription } from '@/lib/stripe/billing';
import { checkoutErrorLogFields } from '@/lib/stripe/checkout';
import { getStripe } from '@/lib/stripe/client';
import { createBillingRepository } from '@/lib/stripe/repository';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That change did not go through. Try again shortly.';

/** Cancel, downgrade to free, resume, or pick the free plan after a lapse. */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const blocked = await blockWhileActing(session.user, 'plan_change');
  if (blocked) return blocked;
  const body = await readJsonObject(request);
  const action = parseSubscriptionAction(body?.action);
  if (!action) return NextResponse.json({ ok: false, error: 'Choose a plan change.' }, { status: 400 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, billing_exempt, subscription_status, free_plan_chosen')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const [billing, picks] = await Promise.all([
      service.from('lo_billing').select('stripe_subscription_id').eq('profile_id', profile.id).maybeSingle(),
      service.from('lo_profile_calculators').select('calculator_slug').eq('profile_id', profile.id),
    ]);
    if (billing.error) throw billing.error;
    if (picks.error) throw picks.error;
    const subscriptionId = billing.data?.stripe_subscription_id ?? null;

    const planned = planSubscriptionChange({
      action,
      tier: loPlanTier(profile),
      hasSubscription: Boolean(subscriptionId),
      savedPicks: (picks.data ?? []).map((row) => row.calculator_slug),
      freeCalculatorSlug: body?.free_calculator_slug,
    });
    if (!planned.ok) return NextResponse.json({ ok: false, error: planned.error }, { status: 400 });
    const { change } = planned;

    if (change.cancelAtPeriodEnd !== null && subscriptionId) {
      const stripe = getStripe();
      if (!stripe) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
      const updated = await stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: change.cancelAtPeriodEnd });
      const snapshot = snapshotFromSubscription(updated);
      if (snapshot) {
        await applySubscriptionSnapshot(createBillingRepository(service), snapshot, Math.floor(Date.now() / 1000), profile.id);
      }
    }

    const patch: { free_plan_chosen: boolean; free_calculator_slug?: string } = { free_plan_chosen: change.freePlanChosen };
    if (change.freeCalculatorSlug) patch.free_calculator_slug = change.freeCalculatorSlug;
    const saved = await service.from('lo_profiles').update(patch).eq('id', profile.id);
    if (saved.error) throw saved.error;

    return NextResponse.json({ ok: true, action });
  } catch (failure) {
    console.error('[lo-subscription]', checkoutErrorLogFields(failure));
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
