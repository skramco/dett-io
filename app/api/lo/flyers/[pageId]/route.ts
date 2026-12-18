import { NextResponse } from 'next/server';
import { blockWhileActing } from '@/lib/admin/acting';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { deleteOwnedFlyer } from '@/lib/lo/deleteFlyer';
import { parseFlyerPrintOptions, updateOwnedFlyerPrint } from '@/lib/lo/editFlyerPrint';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That flyer was not deleted. Try again shortly.';
const SAVE_UNAVAILABLE = 'Those print settings were not saved. Try again shortly.';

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

/** Changes which photos print, and the page 2 gallery switch, on one of the officer's flyers. */
export async function PATCH(request: Request, { params }: RouteParams) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const blocked = await blockWhileActing(session.user, 'flyer_print_edit');
  if (blocked) return blocked;

  const options = parseFlyerPrintOptions(await readJsonObject(request, 64 * 1024));
  if (!options) return NextResponse.json({ ok: false, error: 'Pick the photos to print.' }, { status: 400 });

  const { pageId } = await params;
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: SAVE_UNAVAILABLE }, { status: 503 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const result = await updateOwnedFlyerPrint(service, profile.id, pageId, options);
    if (!result.ok) return NextResponse.json({ ok: false, error: 'That flyer was not found.' }, { status: 404 });
    return NextResponse.json({ ok: true, printPhotos: result.flyer.printPhotos, printGallery: result.flyer.printGallery, galleryPhotos: result.flyer.galleryPhotos });
  } catch {
    console.error('[flyer-print-edit] failed');
    return NextResponse.json({ ok: false, error: SAVE_UNAVAILABLE }, { status: 503 });
  }
}
