import { NextResponse } from 'next/server';
import { recordAdminAction } from '@/lib/admin/acting';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { flyerAccessForProfile } from '@/lib/lo/flyerAccessServer';
import { cleanSingleLine } from '@/lib/lo/share';
import { UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { agentSearchLocation, fetchRealtyApiAgent } from '@/lib/realtyapi/agents';
import { readRealtyApiKey } from '@/lib/realtyapi/photos';
import { normalizeAddress } from '@/lib/rentcast/address';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NOT_FOUND = 'No Realtor.com profile matched that name near this address. Fill in the details by hand.';

/** Finds a listing agent's public profile by name near the flyer address. */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  await recordAdminAction(session.user, 'flyer_agent');
  const { data: profile, error: profileError } = await session.supabase
    .from('lo_profiles')
    .select('billing_exempt, subscription_status, free_plan_chosen, nmls_verified_id')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (profileError) return NextResponse.json({ ok: false, error: NOT_FOUND }, { status: 503 });
  if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });
  if ((await flyerAccessForProfile(profile, createServiceRoleClient())) === 'none') {
    return NextResponse.json({ ok: false, error: UPGRADE_PROMPTS.flyers, upgrade: true }, { status: 403 });
  }

  let name = '';
  let address = '';
  try {
    const body = (await request.json()) as { name?: unknown; address?: unknown };
    name = typeof body.name === 'string' ? cleanSingleLine(body.name, 80) : '';
    address = typeof body.address === 'string' ? body.address : '';
  } catch {
    // Falls through to the checks below.
  }
  if (name.length < 3) return NextResponse.json({ ok: false, error: 'Enter the agent’s full name first.' }, { status: 400 });

  const apiKey = readRealtyApiKey();
  if (!apiKey) return NextResponse.json({ ok: false, error: NOT_FOUND }, { status: 404 });

  const normalized = normalizeAddress(address);
  const location = normalized ? agentSearchLocation(normalized.query) : '';
  const agent = await fetchRealtyApiAgent({ name, location }, apiKey);
  if (!agent) return NextResponse.json({ ok: false, error: NOT_FOUND }, { status: 404 });
  return NextResponse.json({ ok: true, agent });
}
