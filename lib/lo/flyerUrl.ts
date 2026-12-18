/**
 * Readable flyer URLs. The last path segment carries the street address and
 * MLS number for search engines, then the page id, for example
 * /lo/jane-doe/p/123-main-st-austin-tx-78701-mls-2245187-<uuid>. Only the
 * trailing id is read back, so a bare id (links and QR codes printed before
 * this change) still opens the flyer and redirects to the readable URL.
 */

const UUID_AT_END = /([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

const SLUG_MAX = 90;

export interface FlyerUrlParts {
  address: string;
  mlsNumber?: string | null;
}

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/#/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** "123 Main St, Austin, TX 78701" + "2245187" -> "123-main-st-austin-tx-78701-mls-2245187". */
export function flyerUrlSlug(parts: FlyerUrlParts): string {
  let address = slugify(parts.address);
  if (address.length > SLUG_MAX) address = address.slice(0, SLUG_MAX).replace(/-[^-]*$/, '');
  const mls = parts.mlsNumber ? slugify(parts.mlsNumber) : '';
  return [address, mls ? `mls-${mls}` : ''].filter(Boolean).join('-');
}

/** The path segment after /p/. Falls back to the bare id without a flyer. */
export function flyerPathSegment(pageId: string, parts?: FlyerUrlParts | null): string {
  const slug = parts ? flyerUrlSlug(parts) : '';
  return slug ? `${slug}-${pageId}` : pageId;
}

/** The page id at the end of a flyer path segment, or null. */
export function flyerIdFromSegment(segment: string): string | null {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return null;
  }
  const match = UUID_AT_END.exec(decoded);
  if (!match) return null;
  const before = decoded.slice(0, match.index);
  // Either the bare id, or a slug joined to it by a hyphen.
  if (before !== '' && !before.endsWith('-')) return null;
  return match[1].toLowerCase();
}
