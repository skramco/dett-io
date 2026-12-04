import { NextResponse } from 'next/server';
import { isAdminEmail, parseNmlsReviewAction, planNmlsReview } from '@/lib/admin/admin';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin only: approve, reject, or revoke an LO's NMLS ID. */
export async function POST(request: Request) {
  const session = await getRealLoSessionUser();
  if (!session || !isAdminEmail(session.user.email)) return NextResponse.json({ ok: false }, { status: 404 });
  const body = await readJsonObject(request);
  const action = parseNmlsReviewAction(body?.action);
  const profileId = typeof body?.profile_id === 'string' && UUID.test(body.profile_id) ? body.profile_id : null;
  if (!action || !profileId) return NextResponse.json({ ok: false, error: 'Choose a page and an action.' }, { status: 400 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: 'The service role key is not set.' }, { status: 503 });

  const { data: profile, error } = await service
    .from('lo_profiles')
    .select('id, individual_nmls_id, full_name')
    .eq('id', profileId)
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: 'Could not read that page.' }, { status: 503 });
  if (!profile) return NextResponse.json({ ok: false, error: 'That page does not exist.' }, { status: 404 });

  const at = new Date().toISOString();
  const planned = planNmlsReview({ action, individualNmlsId: profile.individual_nmls_id, at });
  if (!planned.ok) return NextResponse.json({ ok: false, error: planned.error }, { status: 400 });

  // Approve only while the NMLS ID is the one shown on the admin page.
  let update = service.from('lo_profiles').update(planned.patch).eq('id', profile.id);
  if (action === 'approve' && planned.nmlsId) update = update.eq('individual_nmls_id', planned.nmlsId);
  const saved = await update.select('id').maybeSingle();
  if (saved.error?.code === '23505') {
    return NextResponse.json(
      { ok: false, error: 'Another page already holds this NMLS ID. Revoke that one first.' },
      { status: 409 },
    );
  }
  if (saved.error || !saved.data) {
    return NextResponse.json({ ok: false, error: 'That change did not save. The NMLS ID may have just changed.' }, { status: 409 });
  }

  if (planned.nmlsId) {
    // The audit row is best effort. The profile write above is what counts.
    await service.from('lo_nmls_checks').insert({
      profile_id: profile.id,
      nmls_id: planned.nmlsId,
      submitted_name: (profile.full_name ?? '').slice(0, 120),
      result: action === 'approve' ? 'verified' : 'rejected',
      matched_name: null,
      source: `dett-admin-${action}`,
      checked_at: at,
    });
  }
  return NextResponse.json({ ok: true, action });
}
