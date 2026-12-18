import { NextResponse } from 'next/server';
import { blockWhileActing } from '@/lib/admin/acting';
import { deleteOwnedFlyer } from '@/lib/lo/deleteFlyer';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That flyer was not deleted. Try again shortly.';

type RouteParams = { params: Promise<{ pageId: string }> };

/** Deletes one of the signed-in officer's flyers. No refund: the free flyer or credit stays used. */
export async function DELETE(_request: Request, { params }: RouteParams) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const blocked = await blockWhileActing(session.user, 'flyer_delete');
  if (blocked) return blocked;

  const { pageId } = await params;
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const result = await deleteOwnedFlyer(service, profile.id, pageId);
    if (result === 'not-found') {
      return NextResponse.json({ ok: false, error: 'That flyer was not found. It may already be deleted.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    console.error('[flyer-delete] failed');
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
