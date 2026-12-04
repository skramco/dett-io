import { safeHttpUrl, toOwnerPreviewProfile, type PublicLoProfile } from '@/lib/lo/display';
import { parseBrandHex } from '@/lib/theme/contrast';
import { draftPatchFromBody, type DraftPatch, type LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { DEFAULT_PREAPPROVAL_LABEL_ID, preapprovalLabelId } from '@/lib/lo/preapprovalLabel';
import {
  generateStateDisclosures,
  statesMissingFields,
  stateDisclosureText,
  type StateLicenseInfo,
  type StateLicenseInfoMap,
} from '@/lib/lo/stateFooter';
import {
  AFFORDABILITY_CALCULATOR_SLUG,
  isCatalogCalculatorSlug,
  type EqualHousingVariant,
  type LoCalculatorPick,
  type LoProfilePublishFields,
} from '@/lib/lo/profile';
import { US_LICENSE_STATES } from '@/lib/lo/states';

const NMLS_ID = /^\d{1,12}$/;

export interface LoEditorForm {
  full_name: string;
  photo_url: string;
  title: string;
  logo_url: string;
  tagline: string;
  individual_nmls_id: string;
  company_legal_name: string;
  company_dba: string;
  company_nmls_id: string;
  address: string;
  phone: string;
  email: string;
  preapproval_url: string;
  /** Apply button label id from PREAPPROVAL_LABEL_OPTIONS. Blank means the default. */
  preapproval_label: string;
  /** Company website domain, such as example.com. */
  company_domain: string;
  /** New York DFS confirmation checkbox. Null when the LO has not touched it this session. */
  ny_dfs_confirm: boolean | null;
  primary_color: string;
  licensed_states: string[];
  /** Per-state license details the footer rules need. The footer lines themselves are generated. */
  state_license_info: StateLicenseInfoMap;
  equal_housing_variant: EqualHousingVariant;
  /** Catalog slugs in display order. Affordability is always first. Paid and exempt pages. */
  calculators: string[];
  /** Free plan: the one calculator shown. Any of the 16. Empty until the LO picks one. */
  free_calculator: string;
  /** Selected states where the LO works under temporary authority. Never labeled licensed. */
  temporary_authority_states: string[];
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
  return {
    full_name: profile.full_name ?? '',
    photo_url: profile.photo_url ?? '',
    title: profile.title.trim() || 'Loan Officer',
    logo_url: profile.logo_url ?? '',
    tagline: profile.tagline ?? '',
    individual_nmls_id: profile.individual_nmls_id ?? '',
    company_legal_name: profile.company_legal_name ?? '',
    company_dba: profile.company_dba ?? '',
    company_nmls_id: profile.company_nmls_id ?? '',
    address: profile.address ?? '',
    phone: profile.phone ?? '',
    email: profile.email ?? '',
    preapproval_url: profile.preapproval_url ?? '',
    preapproval_label: (() => {
      const id = preapprovalLabelId(profile.preapproval_label);
      return id === DEFAULT_PREAPPROVAL_LABEL_ID ? '' : id;
    })(),
    company_domain: profile.company_domain ?? '',
    ny_dfs_confirm: null,
    primary_color: parseBrandHex(profile.primary_color) ?? '',
    licensed_states: [...profile.licensed_states],
    state_license_info: structuredClone(profile.state_license_info ?? {}),
    equal_housing_variant: profile.equal_housing_variant,
    calculators: (parsed.ok ? parsed.picks : [{ calculator_slug: AFFORDABILITY_CALCULATOR_SLUG, sort_order: 0 }]).map(
      (pick) => pick.calculator_slug,
    ),
    free_calculator: profile.free_calculator_slug ?? '',
    temporary_authority_states: profile.temporary_authority_states.filter((code) => profile.licensed_states.includes(code)),
  };
}

/** Body for PATCH /api/lo/draft. Omits verification and publish flags. */
export function editorFormToBody(form: LoEditorForm): Record<string, unknown> {
  return {
    full_name: form.full_name,
    photo_url: form.photo_url,
    title: form.title.trim() || 'Loan Officer',
    logo_url: form.logo_url,
    tagline: form.tagline,
    individual_nmls_id: form.individual_nmls_id,
    company_legal_name: form.company_legal_name,
    company_dba: form.company_dba,
    company_nmls_id: form.company_nmls_id,
    address: form.address,
    phone: form.phone,
    email: form.email,
    preapproval_url: form.preapproval_url,
    preapproval_label: form.preapproval_label,
    company_domain: form.company_domain,
    ...(form.ny_dfs_confirm !== null ? { ny_dfs_confirm: form.ny_dfs_confirm } : {}),
    primary_color: form.primary_color,
    licensed_states: form.licensed_states,
    state_license_info: licenseInfoForStates(form),
    // The server regenerates these from the state rules; sent so older servers still save a line.
    state_disclosures: editorStateLines(form),
    equal_housing_variant: form.equal_housing_variant,
    calculators: form.calculators,
    temporary_authority_states: form.temporary_authority_states.filter((code) => form.licensed_states.includes(code)),
    ...(form.free_calculator ? { free_calculator_slug: form.free_calculator } : {}),
  };
}

export function publishFieldsFromEditor(
  form: LoEditorForm,
  flags: {
    nmls_manually_verified: boolean;
    /** Pass null when the name in the form no longer matches the checked name. */
    nmls_verified_id?: string | null;
    published: boolean;
    billing_exempt: boolean;
    subscription_status: string | null;
    free_plan_chosen?: boolean;
    company_attested_at: string | null;
    company_attestation_text: string | null;
    nmls_verified_states?: readonly string[];
    ny_dfs_website_confirmed_at?: string | null;
  },
): LoProfilePublishFields {
  const disclosures = editorStateLines(form);
  return {
    nmls_manually_verified: flags.nmls_manually_verified,
    nmls_verified_id: flags.nmls_verified_id ?? null,
    published: flags.published,
    billing_exempt: flags.billing_exempt,
    subscription_status: flags.subscription_status,
    free_plan_chosen: flags.free_plan_chosen ?? false,
    free_calculator_slug: emptyToNull(form.free_calculator),
    temporary_authority_states: form.temporary_authority_states.filter((code) => form.licensed_states.includes(code)),
    full_name: emptyToNull(form.full_name),
    individual_nmls_id: normalizeNmlsId(form.individual_nmls_id),
    company_legal_name: emptyToNull(form.company_legal_name),
    company_nmls_id: normalizeNmlsId(form.company_nmls_id),
    address: emptyToNull(form.address),
    phone: emptyToNull(form.phone),
    licensed_states: form.licensed_states,
    state_disclosures: disclosures,
    company_attested_at: flags.company_attested_at,
    company_attestation_text: flags.company_attestation_text,
    company_domain: emptyToNull(form.company_domain),
    nmls_verified_states: flags.nmls_verified_states ?? [],
    ny_dfs_website_confirmed_at: flags.ny_dfs_website_confirmed_at ?? null,
  };
}

/** Every value that clears company approval, the way a draft save stores it (ATTESTATION_RESET_KEYS). */
export function editorLicensingSnapshot(
  form: Pick<LoEditorForm, 'company_legal_name' | 'company_dba' | 'company_nmls_id' | 'licensed_states'> &
    Partial<
      Pick<
        LoEditorForm,
        | 'temporary_authority_states'
        | 'state_license_info'
        | 'preapproval_url'
        | 'preapproval_label'
        | 'equal_housing_variant'
        | 'address'
        | 'phone'
        | 'company_domain'
      >
    >,
): {
  company_legal_name: string | null;
  company_dba: string | null;
  company_nmls_id: string | null;
  licensed_states: string[];
  temporary_authority_states: string[];
  state_license_info?: StateLicenseInfoMap;
  preapproval_url?: string | null;
  preapproval_label?: string | null;
  equal_housing_variant?: EqualHousingVariant;
  address?: string | null;
  phone?: string | null;
  company_domain?: string | null;
} {
  const snapshot: ReturnType<typeof editorLicensingSnapshot> = {
    company_legal_name: emptyToNull(form.company_legal_name),
    company_dba: emptyToNull(form.company_dba),
    company_nmls_id: normalizeNmlsId(form.company_nmls_id),
    licensed_states: [...form.licensed_states],
    temporary_authority_states: [...(form.temporary_authority_states ?? [])].sort(),
  };
  if (form.state_license_info !== undefined) {
    snapshot.state_license_info = licenseInfoForStates({ licensed_states: form.licensed_states, state_license_info: form.state_license_info });
  }
  if (form.preapproval_url !== undefined) snapshot.preapproval_url = emptyToNull(form.preapproval_url);
  if (form.preapproval_label !== undefined) snapshot.preapproval_label = emptyToNull(form.preapproval_label);
  if (form.equal_housing_variant !== undefined) snapshot.equal_housing_variant = form.equal_housing_variant;
  if (form.address !== undefined) snapshot.address = emptyToNull(form.address);
  if (form.phone !== undefined) snapshot.phone = emptyToNull(form.phone);
  if (form.company_domain !== undefined) snapshot.company_domain = emptyToNull(form.company_domain)?.toLowerCase() ?? null;
  return snapshot;
}

export function licenseStateLabel(code: string): string {
  return US_LICENSE_STATES.find((state) => state.code === code)?.name ?? code;
}

/** The form's license details, limited to the selected states. */
export function licenseInfoForStates(form: Pick<LoEditorForm, 'licensed_states' | 'state_license_info'>): StateLicenseInfoMap {
  const info: StateLicenseInfoMap = {};
  for (const code of form.licensed_states) {
    const entry = form.state_license_info[code];
    if (entry && Object.keys(entry).length > 0) info[code] = { ...entry };
  }
  return info;
}

/** Footer lines generated from the state rules for the selected states. */
export function editorStateLines(form: LoEditorForm): Record<string, string> {
  return generateStateDisclosures(form, form.licensed_states);
}

/** The generated footer line for one state, or null while a field is missing. */
export function editorStateLine(form: LoEditorForm, code: string): string | null {
  return stateDisclosureText(form, code);
}

/** Selected states that still need a field before the page can publish. */
export function editorStatesMissingFields(form: LoEditorForm): { code: string; missing: string[] }[] {
  return statesMissingFields(form, form.licensed_states);
}

/** Updates one license detail for a state. Blank values are removed. */
export function setStateLicenseValue(
  form: LoEditorForm,
  code: string,
  key: keyof StateLicenseInfo,
  value: string,
): LoEditorForm {
  const current = { ...(form.state_license_info[code] ?? {}) };
  if (value.trim()) current[key] = value;
  else delete current[key];
  const next = { ...form.state_license_info };
  if (Object.keys(current).length > 0) next[code] = current;
  else delete next[code];
  return { ...form, state_license_info: next };
}

/** Marks or unmarks a selected state as temporary authority. */
export function toggleTemporaryAuthority(form: LoEditorForm, code: string): LoEditorForm {
  if (!form.licensed_states.includes(code)) return form;
  const on = form.temporary_authority_states.includes(code);
  return {
    ...form,
    temporary_authority_states: on
      ? form.temporary_authority_states.filter((item) => item !== code)
      : [...form.temporary_authority_states, code],
  };
}

/** Replaces the selected states. License details for removed states are kept in the form but not saved. */
export function withLicensedStates(form: LoEditorForm, licensedStates: readonly string[]): LoEditorForm {
  return {
    ...form,
    licensed_states: [...licensedStates],
    temporary_authority_states: form.temporary_authority_states.filter((code) => licensedStates.includes(code)),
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

const HTTPS_APPLY_URL = /^https:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/i;

/** Live apply-link check. A saved http link can still round-trip; the preview asks for https. */
export function preapprovalLinkState(value: string): 'empty' | 'good' | 'bad' {
  const trimmed = value.trim();
  if (!trimmed) return 'empty';
  if (!HTTPS_APPLY_URL.test(trimmed)) return 'bad';
  const url = safeHttpUrl(trimmed);
  if (!url?.startsWith('https://')) return 'bad';
  return 'good';
}

/** Unsaved editor fields as the public page would show them. */
export function editorPreviewProfile(form: LoEditorForm, profile: LoDraftProfile): PublicLoProfile {
  return toOwnerPreviewProfile({
    nmls_manually_verified: profile.nmls_manually_verified,
    nmls_verified_id: profile.nmls_verified_id,
    free_calculator_slug: form.free_calculator || null,
    free_plan_chosen: profile.free_plan_chosen,
    temporary_authority_states: form.temporary_authority_states,
    published: profile.published,
    billing_exempt: profile.billing_exempt,
    subscription_status: profile.subscription_status,
    full_name: form.full_name,
    photo_url: form.photo_url,
    title: form.title,
    logo_url: form.logo_url,
    tagline: form.tagline,
    individual_nmls_id: form.individual_nmls_id,
    company_legal_name: form.company_legal_name,
    company_dba: form.company_dba,
    company_nmls_id: form.company_nmls_id,
    phone: form.phone,
    email: form.email,
    preapproval_url: preapprovalLinkState(form.preapproval_url) === 'good' ? form.preapproval_url : null,
    preapproval_label: form.preapproval_label,
    primary_color: form.primary_color,
    licensed_states: form.licensed_states,
    address: form.address,
    state_disclosures: editorStateLines(form),
    state_license_info: licenseInfoForStates(form),
    equal_housing_variant: form.equal_housing_variant,
    company_domain: form.company_domain,
  });
}
