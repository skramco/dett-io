import type { SupabaseClient } from '@supabase/supabase-js';
import { flyerToJson, sanitizeFlyer, type FlyerData } from '@/lib/lo/flyer';
import { PROPERTY_PAGE_ID } from '@/lib/lo/loadFlyerPage';
import type { Database, Json } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

export interface FlyerPrintOptions {
  printPhotos: string[];
  printGallery: boolean;
  galleryPhotos: string[];
}

/** Reads print options from a request body. Photo URLs are checked against the flyer when saved. */
export function parseFlyerPrintOptions(body: unknown): FlyerPrintOptions | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as { printPhotos?: unknown; printGallery?: unknown; galleryPhotos?: unknown };
  if (!Array.isArray(record.printPhotos) || typeof record.printGallery !== 'boolean') return null;
  if (record.galleryPhotos !== undefined && !Array.isArray(record.galleryPhotos)) return null;
  const strings = (list: unknown[]) => list.filter((value): value is string => typeof value === 'string').slice(0, 50);
  return {
    printPhotos: strings(record.printPhotos),
    printGallery: record.printGallery,
    galleryPhotos: Array.isArray(record.galleryPhotos) ? strings(record.galleryPhotos) : [],
  };
}

/** The flyer with only its print photo picks and page 2 switch changed. */
export function withPrintOptions(flyer: FlyerData, options: FlyerPrintOptions): FlyerData | null {
  return sanitizeFlyer({ ...flyerToJson(flyer), printPhotos: options.printPhotos, printGallery: options.printGallery, galleryPhotos: options.galleryPhotos });
}

/**
 * Changes which photos print and whether page 2 prints on one of the
 * officer's own flyers. Nothing else on the flyer changes: no charge, same
 * expiry, same listing data.
 */
export async function updateOwnedFlyerPrint(
  service: Client,
  profileId: string,
  pageId: string,
  options: FlyerPrintOptions,
): Promise<{ ok: true; flyer: FlyerData } | { ok: false }> {
  if (!PROPERTY_PAGE_ID.test(pageId)) return { ok: false };
  const { data, error } = await service
    .from('lo_property_pages')
    .select('flyer')
    .eq('id', pageId)
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw new Error('flyer read failed');
  const current = data?.flyer ? sanitizeFlyer(data.flyer) : null;
  if (!current) return { ok: false };
  const next = withPrintOptions(current, options);
  if (!next) return { ok: false };
  const saved = await service
    .from('lo_property_pages')
    .update({ flyer: flyerToJson(next) as Json })
    .eq('id', pageId)
    .eq('profile_id', profileId);
  if (saved.error) throw new Error('flyer print save failed');
  return { ok: true, flyer: next };
}
