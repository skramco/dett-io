import { NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin/admin';
import { writeAdminAudit } from '@/lib/admin/acting';
import { parseFlyerExpiryChange, planFlyerExpiry } from '@/lib/admin/flyerExpiry';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin only: add days to one flyer's expiry, or set its end date. Logged in the support log. */
export async function POST(request: Request) {
  const session = await getRealLoSessionUser();
  if (!session || !isAdminEmail(session.user.email)) return NextResponse.json({ ok: false }, { status: 404 });
  const body = await readJsonObject(request);
  const pageId = typeof body?.page_id === 'string' && UUID.test(body.page_id) ? body.page_id : null;
  const change = parseFlyerExpiryChange(body);
  if (!pageId || !change) {
    return NextResponse.json({ ok: false, error: 'Enter 1 to 365 days or an end date.' }, { status: 400 });
  }
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: 'The service role key is not set.' }, { status: 503 });

  const { data: page, error } = await service
    .from('lo_property_pages')
    .select('id, profile_id, published_at, expires_at')
    .eq('id', pageId)
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: 'Could not read that flyer.' }, { status: 503 });
  if (!page) return NextResponse.json({ ok: false, error: 'That flyer does not exist.' }, { status: 404 });

  const planned = planFlyerExpiry({ change, expiresAt: page.expires_at, publishedAt: page.published_at, now: new Date() });
  if (!planned.ok) return NextResponse.json({ ok: false, error: planned.error }, { status: 400 });

  // Only while the expiry is still the one read above, so two clicks never stack silently.
  const saved = await service
    .from('lo_property_pages')
    .update({ expires_at: planned.expiresAt })
    .eq('id', page.id)
    .eq('expires_at', page.expires_at)
    .select('id')
    .maybeSingle();
  if (saved.error || !saved.data) {
    return NextResponse.json({ ok: false, error: 'That flyer just changed. Reload and try again.' }, { status: 409 });
  }

  await writeAdminAudit({
    adminEmail: session.user.email ?? 'admin',
    profileId: page.profile_id,
    action: 'flyer_expiry',
    detail: `flyer ${page.id}: ${page.expires_at} -> ${planned.expiresAt}`,
  });
  return NextResponse.json({ ok: true, expiresAt: planned.expiresAt });
}
