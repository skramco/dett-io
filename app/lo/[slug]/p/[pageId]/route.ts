import { NextResponse } from 'next/server';
import { isLoSlug, isRenderableLoProfile, toPublicLoProfile } from '@/lib/lo/display';
import { showPoweredBy } from '@/lib/lo/entitlements';
import { propertyPageAccess, propertyPageMarkup, propertyPageRedirectPath, PROPERTY_PAGE_REDIRECT_STATUS } from '@/lib/lo/propertyPages';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PAGE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request, context: { params: Promise<{ slug: string; pageId: string }> }) {
  const { slug, pageId } = await context.params;
  if (!isLoSlug(slug) || !PAGE_ID.test(pageId)) return new NextResponse('Not found', { status: 404 });
  const service = createServiceRoleClient();
  if (!service) return new NextResponse('Not found', { status: 404 });

  const page = await service
    .from('lo_property_pages')
    .select('id, profile_id, expires_at')
    .eq('id', pageId)
    .maybeSingle();
  if (page.error || !page.data) return new NextResponse('Not found', { status: 404 });

  const profile = await service.from('lo_profiles').select('*').eq('id', page.data.profile_id).maybeSingle();
  if (profile.error || !profile.data || profile.data.slug !== slug) {
    return new NextResponse('Not found', { status: 404 });
  }

  const access = propertyPageAccess({ expiresAt: page.data.expires_at, now: new Date() });
  if (access === 'expired') {
    return NextResponse.redirect(new URL(propertyPageRedirectPath(slug), request.url), PROPERTY_PAGE_REDIRECT_STATUS);
  }

  if (!isRenderableLoProfile(profile.data)) return new NextResponse('Not found', { status: 404 });
  const view = toPublicLoProfile(profile.data);
  if (!view) return new NextResponse('Not found', { status: 404 });
  const html = propertyPageMarkup({
    slug,
    fullName: view.fullName,
    throughDate: page.data.expires_at.slice(0, 10),
    showPoweredBy: showPoweredBy({
      billingExempt: profile.data.billing_exempt,
      hidePoweredBy: profile.data.hide_powered_by,
    }),
  });
  return new NextResponse(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex, nofollow' },
  });
}
