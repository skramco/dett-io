import { NextResponse } from 'next/server';
import { recordAdminAction } from '@/lib/admin/acting';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { flyerAccessForProfile } from '@/lib/lo/flyerAccessServer';
import { lookupFlyerDraft } from '@/lib/lo/flyerLookup';
import { UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UNAVAILABLE = 'That lookup did not finish. Try again shortly, or enter the details by hand.';

/** Looks up one address for a flyer draft. Paid plan only; the officer pays only at publish. */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  await recordAdminAction(session.user, 'flyer_lookup');

  let address = '';
  try {
    const body = (await request.json()) as { address?: unknown };
    address = typeof body.address === 'string' ? body.address : '';
  } catch {
    address = '';
  }

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, billing_exempt, subscription_status, free_plan_chosen, nmls_verified_id')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });
    if ((await flyerAccessForProfile(profile, createServiceRoleClient())) === 'none') {
      return NextResponse.json({ ok: false, error: UPGRADE_PROMPTS.flyers, upgrade: true }, { status: 403 });
    }

    const result = await lookupFlyerDraft({ profileId: profile.id, address });
    if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true, draft: result.draft });
  } catch {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
