import { parseBrandHex } from '@/lib/theme/contrast';
import type { LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { draftPatchFromBody, type DraftPatch } from '@/lib/lo/auth/slugClaim';
import {
  AFFORDABILITY_CALCULATOR_SLUG,
  isCatalogCalculatorSlug,
  type EqualHousingVariant,
  type LoCalculatorPick,
  type LoProfilePublishFields,
} from '@/lib/lo/profile';

const NMLS_ID = /^\d{1,12}$/;

export interface LoEditorForm {
  full_name: string;
  photo_url: string;
  tagline: string;
  individual_nmls_id: string;
  company_legal_name: string;
  company_dba: string;
  company_nmls_id: string;
  address: string;
  phone: string;
  email: string;
  preapproval_url: string;
  primary_color: string;
  licensed_states: string[];
  state_disclosures: Record<string, string>;
  equal_housing_variant: EqualHousingVariant;
  /** Catalog slugs in display order. Affordability is always first. */
  calculators: string[];
}

export interface PickWritePlan {
  /** Non-affordability slugs to remove. Affordability is never included. */
  deleteSlugs: string[];
  /** Temporary sort orders so the unique (profile, sort_order) constraint can move rows. */
  tempUpdates: LoCalculatorPick[];
  finalUpdates: LoCalculatorPick[];
  inserts: LoCalculatorPick[];
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/** NMLS IDs are stored as digits, including leading zeros. Blank is null. */
export function normalizeNmlsId(value: string): string | null {
  const trimmed = value.trim();
  if (!NMLS_ID.test(trimmed)) return null;
  return trimmed;
}

/**
 * Ordered catalog picks. Affordability is locked at sort_order 0 even when
 * the list omits it. Unknown slugs are rejected.
 */
export function editorPicksFromList(
  value: unknown,
): { ok: true; picks: LoCalculatorPick[] } | { ok: false; error: string } {
  if (!Array.isArray(value)) return { ok: false, error: 'Choose calculators from the list.' };
  const slugs: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') return { ok: false, error: 'Choose calculators from the list.' };
    const slug = item.trim();
    if (!slug || slug === AFFORDABILITY_CALCULATOR_SLUG) continue;
    if (!isCatalogCalculatorSlug(slug)) return { ok: false, error: 'Choose calculators from the list.' };
    if (!slugs.includes(slug)) slugs.push(slug);
  }
  return {
    ok: true,
    picks: [
      { calculator_slug: AFFORDABILITY_CALCULATOR_SLUG, sort_order: 0 },
      ...slugs.map((calculator_slug, index) => ({ calculator_slug, sort_order: index + 1 })),
    ],
  };
}

/** Affordability stays at index 0. Unknown slugs and duplicates are ignored. */
export function toggleCalculatorSlug(slugs: readonly string[], slug: string): string[] {
  if (slug === AFFORDABILITY_CALCULATOR_SLUG || !isCatalogCalculatorSlug(slug)) return [...slugs];
  if (slugs.includes(slug)) return slugs.filter((item) => item !== slug);
  return [...slugs, slug];
}

/** Moves a picked calculator up or down. Affordability cannot leave the first slot. */
export function moveCalculatorSlug(slugs: readonly string[], slug: string, direction: -1 | 1): string[] {
  if (slug === AFFORDABILITY_CALCULATOR_SLUG) return [...slugs];
  const next = [...slugs];
  const index = next.indexOf(slug);
  const target = index + direction;
  if (index < 1 || target < 1 || target >= next.length) return next;
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export function orderedCalculatorSlugs(picks: readonly LoCalculatorPick[]): string[] {
  return [...picks]
    .sort((a, b) => a.sort_order - b.sort_order || a.calculator_slug.localeCompare(b.calculator_slug))
    .map((pick) => pick.calculator_slug);
}

/** Writes that replace one profile's picks without moving Affordability off sort_order 0. */
export function planCalculatorPickWrites(
  current: readonly LoCalculatorPick[],
  next: readonly LoCalculatorPick[],
): PickWritePlan {
  const nextOrder = new Map(next.map((pick) => [pick.calculator_slug, pick.sort_order]));
  const currentOrder = new Map(current.map((pick) => [pick.calculator_slug, pick.sort_order]));
  const staying = [...nextOrder.keys()].filter(
    (slug) => slug !== AFFORDABILITY_CALCULATOR_SLUG && currentOrder.has(slug),
  );
  return {
    deleteSlugs: [...currentOrder.keys()].filter(
      (slug) => slug !== AFFORDABILITY_CALCULATOR_SLUG && !nextOrder.has(slug),
    ),
    tempUpdates: staying.map((calculator_slug, index) => ({ calculator_slug, sort_order: 10000 + index })),
    finalUpdates: staying.map((calculator_slug) => ({
      calculator_slug,
      sort_order: nextOrder.get(calculator_slug) ?? 1,
    })),
    inserts: [...nextOrder.entries()]
      .filter(([slug]) => !currentOrder.has(slug))
      .map(([calculator_slug, sort_order]) => ({ calculator_slug, sort_order })),
  };
}

export function editorFormFromProfile(
  profile: LoDraftProfile,
  picks: readonly LoCalculatorPick[],
): LoEditorForm {
  const parsed = editorPicksFromList(orderedCalculatorSlugs(picks));
  const disclosures: Record<string, string> = {};
  for (const [code, line] of Object.entries(profile.state_disclosures)) {
    if (typeof line === 'string') disclosures[code] = line;
  }
  return {
    full_name: profile.full_name ?? '',
    photo_url: profile.photo_url ?? '',
    tagline: profile.tagline ?? '',
    individual_nmls_id: profile.individual_nmls_id ?? '',
    company_legal_name: profile.company_legal_name ?? '',
    company_dba: profile.company_dba ?? '',
    company_nmls_id: profile.company_nmls_id ?? '',
    address: profile.address ?? '',
    phone: profile.phone ?? '',
    email: profile.email ?? '',
    preapproval_url: profile.preapproval_url ?? '',
    primary_color: parseBrandHex(profile.primary_color) ?? '',
    licensed_states: [...profile.licensed_states],
    state_disclosures: disclosures,
    equal_housing_variant: profile.equal_housing_variant,
    calculators: (parsed.ok ? parsed.picks : [{ calculator_slug: AFFORDABILITY_CALCULATOR_SLUG, sort_order: 0 }]).map(
      (pick) => pick.calculator_slug,
    ),
  };
}

/** Body for PATCH /api/lo/draft. Omits verification and publish flags. */
export function editorFormToBody(form: LoEditorForm): Record<string, unknown> {
  return {
    full_name: form.full_name,
    photo_url: form.photo_url,
    tagline: form.tagline,
    individual_nmls_id: form.individual_nmls_id,
    company_legal_name: form.company_legal_name,
    company_dba: form.company_dba,
    company_nmls_id: form.company_nmls_id,
    address: form.address,
    phone: form.phone,
    email: form.email,
    preapproval_url: form.preapproval_url,
    primary_color: form.primary_color,
    licensed_states: form.licensed_states,
    state_disclosures: form.state_disclosures,
    equal_housing_variant: form.equal_housing_variant,
    calculators: form.calculators,
  };
}

export function publishFieldsFromEditor(
  form: LoEditorForm,
  flags: {
    nmls_manually_verified: boolean;
    published: boolean;
    billing_exempt: boolean;
    subscription_status: string | null;
  },
): LoProfilePublishFields {
  const disclosures: Record<string, string> = {};
  for (const code of form.licensed_states) {
    const line = form.state_disclosures[code];
    if (typeof line === 'string' && line.trim()) disclosures[code] = line.trim();
  }
  return {
    nmls_manually_verified: flags.nmls_manually_verified,
    published: flags.published,
    billing_exempt: flags.billing_exempt,
    subscription_status: flags.subscription_status,
    full_name: emptyToNull(form.full_name),
    individual_nmls_id: normalizeNmlsId(form.individual_nmls_id),
    company_legal_name: emptyToNull(form.company_legal_name),
    company_nmls_id: normalizeNmlsId(form.company_nmls_id),
    address: emptyToNull(form.address),
    phone: emptyToNull(form.phone),
    licensed_states: form.licensed_states,
    state_disclosures: disclosures,
  };
}

export function editorPicksForForm(form: LoEditorForm): LoCalculatorPick[] {
  const parsed = editorPicksFromList(form.calculators);
  return parsed.ok
    ? parsed.picks
    : [{ calculator_slug: AFFORDABILITY_CALCULATOR_SLUG, sort_order: 0 }];
}

/**
 * Draft save payload. nmls_manually_verified, published, owner, id, and slug
 * are ignored. calculators, when present, replaces picks.
 */
export function draftSaveFromBody(
  body: unknown,
): { ok: true; patch: DraftPatch; picks?: LoCalculatorPick[] } | { ok: false; error: string } {
  const parsed = draftPatchFromBody(body);
  if (!parsed.ok) return parsed;
  if (!body || typeof body !== 'object' || Array.isArray(body) || !('calculators' in body)) {
    return { ok: true, patch: parsed.patch };
  }
  const picks = editorPicksFromList((body as Record<string, unknown>).calculators);
  if (!picks.ok) return picks;
  return { ok: true, patch: parsed.patch, picks: picks.picks };
}
