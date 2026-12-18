import { flyerPathSegment, type FlyerUrlParts } from '@/lib/lo/flyerUrl';

/** Public origin for links that leave the app, such as QR codes and shared links. */
export const LO_PUBLIC_ORIGIN = 'https://dett.io';

/** The loan officer's public page, e.g. https://dett.io/lo/jane-doe. */
export function loPageUrl(slug: string): string {
  return `${LO_PUBLIC_ORIGIN}/lo/${encodeURIComponent(slug)}`;
}

/**
 * A co-branded property page, e.g.
 * https://dett.io/lo/jane-doe/p/123-main-st-austin-tx-78701-mls-2245187-<id>.
 * Without the flyer's address it is the bare id, which redirects to the same.
 */
export function loPropertyPageUrl(slug: string, pageId: string, flyer?: FlyerUrlParts | null): string {
  return `${LO_PUBLIC_ORIGIN}${loPropertyPagePath(slug, pageId, flyer)}`;
}

/** The same page as a site path, e.g. /lo/jane-doe/p/123-main-st-...-<id>. */
export function loPropertyPagePath(slug: string, pageId: string, flyer?: FlyerUrlParts | null): string {
  return `/lo/${encodeURIComponent(slug)}/p/${encodeURIComponent(flyerPathSegment(pageId, flyer))}`;
}
