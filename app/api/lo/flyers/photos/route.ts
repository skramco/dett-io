import { NextResponse } from 'next/server';
import { recordAdminAction } from '@/lib/admin/acting';
import { flyerAccessForProfile } from '@/lib/lo/flyerAccessServer';
import { UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { LO_ASSET_MAX_BYTES, LO_ASSETS_BUCKET, extensionForImage, sniffImageType } from '@/lib/lo/assets';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That upload did not finish. Try again shortly.';
const BAD_FILE = 'Choose a JPG, PNG, or WebP under 5 MB.';

/**
 * Uploads one flyer image (a listing photo or the Realtor's headshot) to the
 * officer's own folder. Returns its public URL. Nothing is written to the
 * profile; the URL is saved with the flyer when it publishes.
 */
export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  await recordAdminAction(session.user, 'flyer_photo');
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: BAD_FILE }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File) || file.size <= 0 || file.size > LO_ASSET_MAX_BYTES) {
    return NextResponse.json({ ok: false, error: BAD_FILE }, { status: 400 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const imageType = sniffImageType(bytes);
  if (!imageType) return NextResponse.json({ ok: false, error: BAD_FILE }, { status: 400 });

  try {
    const { data: profile, error } = await session.supabase
      .from('lo_profiles')
      .select('id, billing_exempt, subscription_status, free_plan_chosen, nmls_verified_id')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return NextResponse.json({ ok: false, error: 'Claim your page before uploading.' }, { status: 404 });
    if ((await flyerAccessForProfile(profile, createServiceRoleClient())) === 'none') {
      return NextResponse.json({ ok: false, error: UPGRADE_PROMPTS.flyers, upgrade: true }, { status: 403 });
    }

    const path = `${profile.id}/flyer/${crypto.randomUUID()}.${extensionForImage(imageType)}`;
    const uploaded = await service.storage.from(LO_ASSETS_BUCKET).upload(path, bytes, {
      contentType: imageType,
      upsert: false,
    });
    if (uploaded.error) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
    const url = service.storage.from(LO_ASSETS_BUCKET).getPublicUrl(path).data.publicUrl;
    return NextResponse.json({ ok: true, url });
  } catch {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
