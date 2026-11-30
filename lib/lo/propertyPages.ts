import { NOT_A_COMMITMENT_LINE, TECHNOLOGY_LINE } from '@/lib/lo/compliance';
import { PROPERTY_PAGE_LIFE_DAYS } from '@/lib/lo/editorPlan';

export const PROPERTY_PAGE_REDIRECT_STATUS = 302;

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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Plain page. The not-a-lender line stays. Powered by follows the paid add-on. */
export function propertyPageMarkup(input: {
  slug: string;
  fullName: string;
  throughDate: string;
  showPoweredBy: boolean;
}): string {
  const name = escapeHtml(input.fullName);
  const through = escapeHtml(input.throughDate);
  const href = escapeHtml(propertyPageRedirectPath(input.slug));
  const powered = input.showPoweredBy ? '<p>Powered by Dett.io</p>' : '';
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${name} property page</title></head>
<body>
<main>
<h1>${name}</h1>
<p>This property page stays up through ${through}. Then this address redirects to the loan officer page.</p>
<p><a href="${href}">Open the loan officer page</a></p>
<p>${escapeHtml(TECHNOLOGY_LINE)}</p>
${powered}
<p>${escapeHtml(NOT_A_COMMITMENT_LINE)}</p>
</main>
</body>
</html>`;
}
