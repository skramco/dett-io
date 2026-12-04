import { NextResponse } from 'next/server';
import { ADMIN_ACT_AS_COOKIE, ADMIN_ACT_AS_MAX_AGE, isAdminEmail, parseActAsProfileId } from '@/lib/admin/access';
import { writeAdminAudit } from '@/lib/admin/acting';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

/** Admin only: start editing as one LO, for support. Logged in lo_admin_audit. */
export async function POST(request: Request) {
  const session = await getRealLoSessionUser();
  if (!session || !isAdminEmail(session.user.email)) return NextResponse.json({ ok: false }, { status: 404 });
  const body = await readJsonObject(request);
  const profileId = parseActAsProfileId(body?.profile_id);
  if (!profileId) return NextResponse.json({ ok: false, error: 'Choose a page.' }, { status: 400 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: 'The service role key is not set.' }, { status: 503 });

  const { data, error } = await service.from('lo_profiles').select('id, slug, owner_user_id').eq('id', profileId).maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: 'Could not read that page.' }, { status: 503 });
  if (!data) return NextResponse.json({ ok: false, error: 'That page does not exist.' }, { status: 404 });
  if (!data.owner_user_id) {
    return NextResponse.json({ ok: false, error: 'That page has no owner account to edit as.' }, { status: 400 });
  }

  await writeAdminAudit({ adminEmail: session.user.email!, profileId: data.id, action: 'act_as_start', detail: data.slug });
  const response = NextResponse.json({ ok: true, redirect: '/lo/edit' });
  response.cookies.set(ADMIN_ACT_AS_COOKIE, data.id, { ...COOKIE_OPTIONS, maxAge: ADMIN_ACT_AS_MAX_AGE });
  return response;
}

/** Stop editing as the LO. Works for anyone, so a stale cookie can always be cleared. */
export async function DELETE(request: Request) {
  const session = await getRealLoSessionUser();
  const cookie = request.headers.get('cookie') ?? '';
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${ADMIN_ACT_AS_COOKIE}=([^;]+)`));
  const profileId = parseActAsProfileId(match ? decodeURIComponent(match[1]) : null);
  if (session && isAdminEmail(session.user.email) && profileId) {
    await writeAdminAudit({ adminEmail: session.user.email!, profileId, action: 'act_as_stop' });
  }
  const response = NextResponse.json({ ok: true, redirect: '/admin' });
  response.cookies.set(ADMIN_ACT_AS_COOKIE, '', { ...COOKIE_OPTIONS, maxAge: 0 });
  return response;
}
