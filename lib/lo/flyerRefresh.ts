import 'server-only';
import { flyerToJson, FLYER_MAX_PHOTOS, sanitizeFlyer, type FlyerData } from '@/lib/lo/flyer';
import { lookupFlyerDraft } from '@/lib/lo/flyerLookup';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import type { Json } from '@/lib/supabase/types';

/** Flyers capped photos at 12 before the cap went up; a full set may have been cut short. */
const OLD_PHOTO_CAP = 12;

/** True for a flyer saved before lookups kept home details and ZIP statistics. */
export function flyerNeedsRefresh(flyer: FlyerData | null): flyer is FlyerData {
  return flyer !== null && flyer.details === null && flyer.market === null;
}

/**
 * New data for an existing flyer, without touching what the officer chose:
 * adds home details and ZIP statistics, and when the listing photos were cut
 * at the old cap, appends the rest of the listing photos after them.
 */
export function mergeRefreshedFlyer(current: FlyerData, fresh: FlyerData): FlyerData {
  const photos =
    current.photoSource === 'listing' && current.photos.length >= OLD_PHOTO_CAP
      ? [...current.photos, ...fresh.photos.filter((photo) => !current.photos.includes(photo))].slice(0, FLYER_MAX_PHOTOS)
      : current.photos;
  return { ...current, details: fresh.details, market: fresh.market, photos };
}

/**
 * Looks the address up again and saves the new data on the flyer row. Runs
 * after the response, so the visitor never waits on RentCast; the next view
 * shows the new data. A lookup with nothing new saves nothing.
 */
export async function refreshFlyerData(input: { pageId: string; profileId: string; flyer: FlyerData }): Promise<void> {
  const service = createServiceRoleClient();
  if (!service) return;
  const result = await lookupFlyerDraft({ profileId: input.profileId, address: input.flyer.address });
  if (!result.ok || (result.draft.details === null && result.draft.market === null)) return;
  // Merge into the row as it is now, so an edit saved during the lookup is kept.
  const latest = await service.from('lo_property_pages').select('flyer').eq('id', input.pageId).maybeSingle();
  const current = latest.data?.flyer ? sanitizeFlyer(latest.data.flyer) : null;
  if (!current || !flyerNeedsRefresh(current)) return;
  const merged = mergeRefreshedFlyer(current, result.draft);
  const { error } = await service
    .from('lo_property_pages')
    .update({ flyer: flyerToJson(merged) as Json })
    .eq('id', input.pageId);
  if (error) console.error('[flyer] refresh save failed', error.message);
}
