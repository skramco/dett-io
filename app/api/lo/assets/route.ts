import { NextResponse } from 'next/server';
import { recordAdminAction } from '@/lib/admin/acting';
import {
  LO_ASSET_MAX_BYTES,
  LO_ASSETS_BUCKET,
  extensionForImage,
  isLoAssetKind,
  loAssetColumn,
  loAssetObjectPath,
  sniffImageType,
  type LoAssetKind,
} from '@/lib/lo/assets';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'That upload did not finish. Try again shortly.';

async function ownedProfileId(session: NonNullable<Awaited<ReturnType<typeof getLoSessionUser>>>) {
  const { data, error } = await session.supabase
    .from('lo_profiles')
    .select('id')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error('profile lookup failed');
  return data?.id ?? null;
}

async function clearOtherFiles(
  service: NonNullable<ReturnType<typeof createServiceRoleClient>>,
  profileId: string,
  kind: LoAssetKind,
  keepPath: string | null,
) {
  const folder = `${profileId}/${kind}`;
  const listed = await service.storage.from(LO_ASSETS_BUCKET).list(folder);
  if (listed.error || !listed.data) return;
  const paths = listed.data
    .map((item) => `${folder}/${item.name}`)
    .filter((path) => path !== keepPath && !path.endsWith('/'));
  if (paths.length === 0) return;
  await service.storage.from(LO_ASSETS_BUCKET).remove(paths);
}

export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  await recordAdminAction(session.user, 'asset_remove');
  await recordAdminAction(session.user, 'asset_upload');
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: 'Choose a JPG, PNG, or WebP under 5 MB.' }, { status: 400 });
  }

  const kind = form.get('kind');
  const file = form.get('file');
  if (!isLoAssetKind(kind) || !(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'Choose a JPG, PNG, or WebP under 5 MB.' }, { status: 400 });
  }
  if (file.size <= 0 || file.size > LO_ASSET_MAX_BYTES) {
    return NextResponse.json({ ok: false, error: 'Choose a JPG, PNG, or WebP under 5 MB.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const imageType = sniffImageType(bytes);
  if (!imageType) {
    return NextResponse.json({ ok: false, error: 'Choose a JPG, PNG, or WebP under 5 MB.' }, { status: 400 });
  }

  try {
    const profileId = await ownedProfileId(session);
    if (!profileId) return NextResponse.json({ ok: false, error: 'Claim your page before uploading.' }, { status: 404 });

    const path = loAssetObjectPath(profileId, kind, crypto.randomUUID(), extensionForImage(imageType));
    const uploaded = await service.storage.from(LO_ASSETS_BUCKET).upload(path, bytes, {
      contentType: imageType,
      upsert: false,
    });
    if (uploaded.error) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

    const url = service.storage.from(LO_ASSETS_BUCKET).getPublicUrl(path).data.publicUrl;
    const column = loAssetColumn(kind);
    const saved = await session.supabase
      .from('lo_profiles')
      .update(column === 'photo_url' ? { photo_url: url } : { logo_url: url })
      .eq('id', profileId)
      .eq('owner_user_id', session.user.id);
    if (saved.error) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

    await clearOtherFiles(service, profileId, kind, path);
    return NextResponse.json({ ok: true, url, kind });
  } catch {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Choose a photo or logo to remove.' }, { status: 400 });
  }
  const kind = body && typeof body === 'object' ? (body as { kind?: unknown }).kind : null;
  if (!isLoAssetKind(kind)) {
    return NextResponse.json({ ok: false, error: 'Choose a photo or logo to remove.' }, { status: 400 });
  }

  try {
    const profileId = await ownedProfileId(session);
    if (!profileId) return NextResponse.json({ ok: false, error: 'Claim your page before uploading.' }, { status: 404 });
    const column = loAssetColumn(kind);
    const saved = await session.supabase
      .from('lo_profiles')
      .update(column === 'photo_url' ? { photo_url: null } : { logo_url: null })
      .eq('id', profileId)
      .eq('owner_user_id', session.user.id);
    if (saved.error) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
    await clearOtherFiles(service, profileId, kind, null);
    return NextResponse.json({ ok: true, kind });
  } catch {
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
