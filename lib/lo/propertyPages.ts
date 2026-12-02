import { PROPERTY_PAGE_LIFE_DAYS } from '@/lib/lo/editorPlan';

const DAY_MS = 24 * 60 * 60 * 1000;

export function propertyPageExpiresAt(publishedAt: Date): Date {
  return new Date(publishedAt.getTime() + PROPERTY_PAGE_LIFE_DAYS * DAY_MS);
}

export function propertyPageAccess(input: {
  expiresAt: string | null;
  now: Date;
}): 'missing' | 'expired' | 'live' {
  if (!input.expiresAt) return 'missing';
  const expires = Date.parse(input.expiresAt);
  if (!Number.isFinite(expires) || expires <= input.now.getTime()) return 'expired';
  return 'live';
}

/** Expired property pages redirect to the officer's main page. */
export function propertyPageRedirectPath(slug: string): string {
  return `/lo/${slug}`;
}
