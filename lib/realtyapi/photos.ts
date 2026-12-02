/**
 * Listing photos from RealtyAPI (realtyapi.io), an unofficial Realtor.com data
 * API. Used for photos only. Property numbers come from RentCast.
 *
 * The response shape is not documented publicly, so the parser walks the JSON
 * and collects image URLs under photo-ish keys (photos, primary_photo, photo,
 * images), the way Realtor.com payloads nest them ({ href }).
 */

export const REALTYAPI_BASE_URL = 'https://realtor.realtyapi.io';
export const REALTYAPI_DETAILS_BY_ADDRESS = `${REALTYAPI_BASE_URL}/details/byaddress`;
export const REALTYAPI_MAX_PHOTOS = 12;

const PHOTO_KEYS = new Set(['photos', 'photo', 'primary_photo', 'primaryphoto', 'images', 'image']);
const IMAGE_HINT = /\.(jpe?g|png|webp)(\?|$)|rdcpix\.com|\/photos?\//i;

function upgradeRdcPhoto(url: string): string {
  // Realtor.com CDN thumbnails end in s.jpg; the large rendition ends in od-w1024_h768.jpg.
  if (!/rdcpix\.com/i.test(url)) return url;
  return url.replace(/(m\d+)s\.jpg$/i, '$1od-w1024_h768.jpg');
}

function httpsImage(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const out = url.toString();
    return IMAGE_HINT.test(out) ? upgradeRdcPhoto(out) : null;
  } catch {
    return null;
  }
}

export function extractRealtyApiPhotos(body: unknown, max = REALTYAPI_MAX_PHOTOS): string[] {
  const found: string[] = [];
  const seen = new Set<unknown>();

  function visit(value: unknown, underPhotoKey: boolean, depth: number): void {
    if (found.length >= max || depth > 12 || value === null || value === undefined) return;
    if (typeof value === 'string') {
      if (!underPhotoKey) return;
      const url = httpsImage(value);
      if (url && !found.includes(url)) found.push(url);
      return;
    }
    if (typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      for (const item of value) visit(item, underPhotoKey, depth + 1);
      return;
    }
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const lower = key.toLowerCase();
      if (/agent|advertiser|office|broker|branding|logo|street_view|map/.test(lower)) continue;
      visit(child, underPhotoKey || PHOTO_KEYS.has(lower) || lower.endsWith('photos'), depth + 1);
    }
  }

  visit(body, false, 0);
  return found;
}

export function readRealtyApiKey(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env.REALTYAPI_KEY?.trim();
  return value ? value : undefined;
}

/** One lookup. Never throws; returns [] on any failure. */
export async function fetchRealtyApiPhotos(
  address: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string[]> {
  const url = new URL(REALTYAPI_DETAILS_BY_ADDRESS);
  url.searchParams.set('address', address);
  try {
    const response = await fetchImpl(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json', 'x-realtyapi-key': apiKey },
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (response.status !== 200) return [];
    return extractRealtyApiPhotos((await response.json()) as unknown);
  } catch {
    return [];
  }
}
