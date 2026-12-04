import { NextResponse } from 'next/server';
import { isLikelyBot, parseLoTrack } from '@/lib/lo/analytics';
import { recordLoEvent } from '@/lib/lo/analyticsServer';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { fetchPublishableLoProfile } from '@/lib/lo/loadProfile';
import { clientIp, takeRateLimitSlot } from '@/lib/lo/share';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

export const dynamic = 'force-dynamic';

const buckets = new Map<string, number[]>();
const MINUTE_MS = 60 * 1000;
const TRACK_LIMIT = 60;

/**
 * Counts a public page view, a flyer view, or a calculator opened. Answers
 * 204 whatever happens, so a visitor never sees an error from analytics.
 * Stores no IP address or user agent; the IP is only used in memory to
 * slow down floods.
 */
export async function POST(request: Request) {
  const done = new NextResponse(null, { status: 204 });
  if (isLikelyBot(request.headers.get('user-agent'))) return done;
  if (!takeRateLimitSlot(buckets, clientIp(request), TRACK_LIMIT, MINUTE_MS, Date.now())) return done;
  const input = parseLoTrack(await readJsonObject(request, 1024));
  if (!input) return done;
  try {
    const profile = await fetchPublishableLoProfile(input.slug);
    const service = createServiceRoleClient();
    if (!profile || !service) return done;
    if (input.pageId) {
      const { data } = await service
        .from('lo_property_pages')
        .select('id')
        .eq('id', input.pageId)
        .eq('profile_id', profile.id)
        .maybeSingle();
      if (!data) return done;
    }
    await recordLoEvent(service, {
      profileId: profile.id,
      kind: input.kind,
      calculatorSlug: input.calculator,
      propertyPageId: input.pageId,
      source: input.source,
    });
  } catch {
    // Analytics never fails a page.
  }
  return done;
}
