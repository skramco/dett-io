/** Public origin for links that leave the app, such as QR codes and shared links. */
export const LO_PUBLIC_ORIGIN = 'https://dett.io';

/** The loan officer's public page, e.g. https://dett.io/lo/jane-doe. */
export function loPageUrl(slug: string): string {
  return `${LO_PUBLIC_ORIGIN}/lo/${encodeURIComponent(slug)}`;
}

/** A co-branded property page, e.g. https://dett.io/lo/jane-doe/p/<id>. */
export function loPropertyPageUrl(slug: string, pageId: string): string {
  return `${loPageUrl(slug)}/p/${encodeURIComponent(pageId)}`;
}
