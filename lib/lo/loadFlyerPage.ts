import { after } from 'next/server';
import { flyerIdFromSegment } from '@/lib/lo/flyerUrl';
import { flyerNeedsRefresh, refreshFlyerData } from '@/lib/lo/flyerRefresh';
import { isLoSlug, type PublicLoProfile } from '@/lib/lo/display';
import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { sanitizeFlyer, type FlyerData } from '@/lib/lo/flyer';
import { loadLoPageModel } from '@/lib/lo/loadLoPage';
import { propertyPageAccess } from '@/lib/lo/propertyPages';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

export const PROPERTY_PAGE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Flyers being refreshed by this server instance, so metadata and page renders start one lookup. */
const refreshing = new Set<string>();

export type FlyerPageModel =
  | { kind: 'not-found' }
  | { kind: 'expired' }
  | {
      kind: 'live';
      pageId: string;
      expiresAt: string;
      flyer: FlyerData | null;
      profile: PublicLoProfile;
      picks: LoPickInput[];
    };

/**
 * One flyer by id, or by a readable path segment that ends in the id. Expired flyers report 'expired' so the caller redirects
 * to the officer page. A flyer under an unpublished profile is not found.
 */
export async function loadFlyerPage(slug: string, segment: string, now = new Date()): Promise<FlyerPageModel> {
  const pageId = flyerIdFromSegment(segment);
  if (!isLoSlug(slug) || !pageId || !PROPERTY_PAGE_ID.test(pageId)) return { kind: 'not-found' };
  const service = createServiceRoleClient();
  if (!service) return { kind: 'not-found' };

  const page = await service
    .from('lo_property_pages')
    .select('id, profile_id, expires_at, flyer')
    .eq('id', pageId)
    .maybeSingle();
  if (page.error) return { kind: 'not-found' };
  if (!page.data) {
    // A deleted flyer (or a mistyped id) under a real officer slug goes to the officer page,
    // like an expired one, so printed QR codes still land somewhere useful.
    const officer = await service.from('lo_profiles').select('id').eq('slug', slug).maybeSingle();
    return officer.data && !officer.error ? { kind: 'expired' } : { kind: 'not-found' };
  }

  const owner = await service.from('lo_profiles').select('slug').eq('id', page.data.profile_id).maybeSingle();
  if (owner.error || !owner.data || owner.data.slug !== slug) return { kind: 'not-found' };

  if (propertyPageAccess({ expiresAt: page.data.expires_at, now }) === 'expired') return { kind: 'expired' };

  const model = await loadLoPageModel(slug);
  if (model.kind !== 'public') return { kind: 'not-found' };

  const flyer = page.data.flyer === null ? null : sanitizeFlyer(page.data.flyer);
  if (flyerNeedsRefresh(flyer) && !refreshing.has(page.data.id)) {
    const target = { pageId: page.data.id, profileId: page.data.profile_id, flyer };
    refreshing.add(target.pageId);
    after(() => refreshFlyerData(target).catch(() => undefined).finally(() => refreshing.delete(target.pageId)));
  }

  return {
    kind: 'live',
    pageId: page.data.id,
    expiresAt: page.data.expires_at,
    flyer,
    profile: model.profile,
    picks: model.picks,
  };
}

export function flyerThroughDate(expiresAt: string): string {
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(parsed);
}
