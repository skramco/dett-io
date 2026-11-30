import { isLoSlug } from '@/lib/lo/display';
import { AFFORDABILITY_CALCULATOR_SLUG, EQUAL_HOUSING_VARIANTS, type EqualHousingVariant } from '@/lib/lo/profile';

const SLUG_SUFFIXES = ['lo', 'home', 'page', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export interface LoDraftProfile {
  id: string;
  slug: string;
  full_name: string | null;
  tagline: string | null;
  phone: string | null;
  email: string | null;
  company_legal_name: string | null;
  company_dba: string | null;
  equal_housing_variant: EqualHousingVariant;
}

export interface DraftPatch {
  full_name?: string | null;
  tagline?: string | null;
  phone?: string | null;
  email?: string | null;
  company_legal_name?: string | null;
  company_dba?: string | null;
  equal_housing_variant?: EqualHousingVariant;
}

const STRING_LIMITS = {
  full_name: 120,
  tagline: 200,
  phone: 40,
  email: 254,
  company_legal_name: 200,
  company_dba: 200,
} as const;

const CONTACT_EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export function normalizeLoSlug(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

export function slugCandidates(slug: string): string[] {
  if (!isLoSlug(slug)) return [];
  return SLUG_SUFFIXES.map((suffix) => `${slug}-${suffix}`).filter((candidate) => isLoSlug(candidate));
}

export function suggestSlugAlternatives(slug: string, taken: ReadonlySet<string>, limit = 3): string[] {
  const suggestions: string[] = [];
  for (const candidate of slugCandidates(slug)) {
    if (taken.has(candidate)) continue;
    suggestions.push(candidate);
    if (suggestions.length >= limit) break;
  }
  return suggestions;
}

export function decideSlugClaim(args: {
  slug: string;
  alreadyOwns: boolean;
  taken: boolean;
  takenSlugs: ReadonlySet<string>;
}):
  | { type: 'resume' }
  | { type: 'invalid' }
  | { type: 'taken'; suggestions: string[] }
  | { type: 'create' } {
  if (args.alreadyOwns) return { type: 'resume' };
  if (!isLoSlug(args.slug)) return { type: 'invalid' };
  if (args.taken) return { type: 'taken', suggestions: suggestSlugAlternatives(args.slug, args.takenSlugs) };
  return { type: 'create' };
}

/** New drafts start with Affordability locked at sort_order 0. */
export function initialDraftPicks(): [{ calculator_slug: typeof AFFORDABILITY_CALCULATOR_SLUG; sort_order: 0 }] {
  return [{ calculator_slug: AFFORDABILITY_CALCULATOR_SLUG, sort_order: 0 }];
}

function optionalString(
  value: unknown,
  max: number,
  email: boolean,
): { ok: true; value: string | null } | { ok: false } {
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > max) return { ok: false };
  if (email && !CONTACT_EMAIL.test(trimmed.toLowerCase())) return { ok: false };
  return { ok: true, value: email ? trimmed.toLowerCase() : trimmed };
}

/**
 * Fields an LO may save on a draft.
 * nmls_manually_verified, owner_user_id, id, and slug are ignored.
 */
export function draftPatchFromBody(body: unknown): { ok: true; patch: DraftPatch } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Enter the draft details again.' };
  }
  const record = body as Record<string, unknown>;
  const patch: DraftPatch = {};

  for (const key of Object.keys(STRING_LIMITS) as (keyof typeof STRING_LIMITS)[]) {
    if (!(key in record)) continue;
    const parsed = optionalString(record[key], STRING_LIMITS[key], key === 'email');
    if (!parsed.ok) return { ok: false, error: 'Check the highlighted details and save again.' };
    patch[key] = parsed.value;
  }

  if ('equal_housing_variant' in record) {
    const variant = record.equal_housing_variant;
    if (variant !== 'opportunity' && variant !== 'lender') {
      return { ok: false, error: 'Choose an equal housing label.' };
    }
    patch.equal_housing_variant = variant;
  }

  return { ok: true, patch };
}

export function isEqualHousingVariant(value: string): value is EqualHousingVariant {
  return (EQUAL_HOUSING_VARIANTS as readonly string[]).includes(value);
}
