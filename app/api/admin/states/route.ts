import { NextResponse } from 'next/server';
import { isAdminEmail, parseNewYorkReviewAction, planNewYorkReview, planStateVerification } from '@/lib/admin/admin';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Admin only. Saves the per-state NMLS Consumer Access check (checks), or the
 * New York DFS website decision (new_york: approve | revoke).
 */
export async function POST(request: Request) {
  const session = await getRealLoSessionUser();
  if (!session || !isAdminEmail(session.user.email)) return NextResponse.json({ ok: false }, { status: 404 });
  const body = await readJsonObject(request);
  const profileId = typeof body?.profile_id === 'string' && UUID.test(body.profile_id) ? body.profile_id : null;
  if (!profileId) return NextResponse.json({ ok: false, error: 'Choose a page.' }, { status: 400 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: 'The service role key is not set.' }, { status: 503 });

  const { data: profile, error } = await service
    .from('lo_profiles')
    .select('id, licensed_states, nmls_verified_states, ny_dfs_lo_confirmed_at')
    .eq('id', profileId)
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: 'Could not read that page.' }, { status: 503 });
  if (!profile) return NextResponse.json({ ok: false, error: 'That page does not exist.' }, { status: 404 });

  const at = new Date().toISOString();
  const newYork = parseNewYorkReviewAction(body?.new_york);
  const planned = newYork
    ? planNewYorkReview({
        action: newYork,
        loConfirmedAt: profile.ny_dfs_lo_confirmed_at ?? null,
        verifiedStates: profile.nmls_verified_states ?? [],
        at,
      })
    : planStateVerification({ selected: profile.licensed_states ?? [], checks: body?.checks, at });
  if (!planned.ok) return NextResponse.json({ ok: false, error: planned.error }, { status: 400 });

  const saved = await service.from('lo_profiles').update(planned.patch).eq('id', profile.id).select('id').maybeSingle();
  if (saved.error || !saved.data) return NextResponse.json({ ok: false, error: 'That change did not save.' }, { status: 409 });
  return NextResponse.json({ ok: true });
}
