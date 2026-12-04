import { parseCompanyDomain, parsePreapprovalLabel } from '@/lib/lo/preapprovalLabel';
import { isLoSlug, safeHttpUrl } from '@/lib/lo/display';
import type { NmlsCheckResult } from '@/lib/lo/nmlsCheck';
import {
  AFFORDABILITY_CALCULATOR_SLUG,
  EQUAL_HOUSING_VARIANTS,
  isCatalogCalculatorSlug,
  type EqualHousingVariant,
} from '@/lib/lo/profile';
import { freeCalculatorSlug } from '@/lib/lo/tier';
import { parseBrandHex } from '@/lib/theme/contrast';
import type { Json } from '@/lib/supabase/types';
import type { LoProfileRow } from '@/lib/lo/loadProfile';
import { parseStateLicenseInfo, stateLicenseInfoRecord, type StateLicenseInfoMap } from '@/lib/lo/stateFooter';

const SLUG_SUFFIXES = ['lo', 'home', 'page', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export interface LoDraftProfile {
  id: string;
  slug: string;
  full_name: string | null;
  photo_url: string | null;
  /** Public role line. Stored text, 1 to 60 characters. */
  title: string;
  logo_url: string | null;
  tagline: string | null;
  individual_nmls_id: string | null;
  company_legal_name: string | null;
  company_dba: string | null;
  company_nmls_id: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  preapproval_url: string | null;
  /** Apply button text. Null means the default. */
  preapproval_label?: string | null;
  primary_color: string | null;
  licensed_states: string[];
  state_disclosures: Record<string, string>;
  /** Per-state license details the state footer rules need, such as a state license number. */
  state_license_info: StateLicenseInfoMap;
  equal_housing_variant: EqualHousingVariant;
  /** Read-only. Support override for NMLS verification. The automated check sets nmls_verified_id. */
  nmls_manually_verified: boolean;
  /** Read-only on draft save. The publish action sets this. */
  published: boolean;
  /** Read-only. Seeded samples are exempt. Owners cannot set this. */
  billing_exempt: boolean;
  /** Read-only copy of the Stripe subscription status. */
  subscription_status: string | null;
  /** Read-only. True when Remove branding is on an active subscription. */
  hide_powered_by?: boolean;
  /** Read-only. The publish route sets this. Owners cannot write it. */
  company_attested_at: string | null;
  /** Read-only exact attestation sentence. Owners cannot write it. */
  company_attestation_text: string | null;
  /** Free plan: the one calculator the LO picked. Any of the 16. Null until they pick. */
  free_calculator_slug: string | null;
  /** Read-only. The LO chose the free plan after a paid subscription. */
  free_plan_chosen: boolean;
  /** States in licensed_states where the LO works under temporary authority. */
  temporary_authority_states: string[];
  /** Read-only. Set when Dett.io approves the NMLS ID. Cleared when the NMLS ID or name changes. */
  nmls_verified_id: string | null;
  /** Read-only. Latest NMLS decision, or null while pending authorization. */
  nmls_check_result: NmlsCheckResult | null;
  /** Read-only. When the latest NMLS check ran. */
  nmls_checked_at: string | null;
  /** Company website domain, such as example.com. Required to publish. */
  company_domain: string | null;
  /** Read-only. States an admin verified on NMLS Consumer Access. */
  nmls_verified_states: string[];
  /** Read-only. When an admin last checked the states. */
  nmls_states_checked_at: string | null;
  /** The LO confirmed their company's New York DFS website authorization covers the page. */
  ny_dfs_lo_confirmed_at: string | null;
  /** Read-only. An admin accepted the New York DFS confirmation. New York can be selected after this. */
  ny_dfs_website_confirmed_at: string | null;
}

export interface DraftPatch {
  full_name?: string | null;
  photo_url?: string | null;
  title?: string;
  logo_url?: string | null;
  tagline?: string | null;
  individual_nmls_id?: string | null;
  company_legal_name?: string | null;
  company_dba?: string | null;
  company_nmls_id?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  preapproval_url?: string | null;
  preapproval_label?: string | null;
  primary_color?: string | null;
  licensed_states?: string[];
  state_disclosures?: Record<string, string>;
  state_license_info?: StateLicenseInfoMap;
  equal_housing_variant?: EqualHousingVariant;
  free_calculator_slug?: string;
  temporary_authority_states?: string[];
  company_domain?: string | null;
  /** Set from the LO's New York DFS confirmation checkbox. */
  ny_dfs_lo_confirmed_at?: string | null;
}

const STRING_LIMITS = {
  full_name: 120,
  tagline: 200,
  phone: 40,
  email: 254,
  company_legal_name: 200,
  company_dba: 200,
  address: 300,
} as const;

const NMLS_ID = /^\d{1,12}$/;
const STATE_CODE = /^[A-Z]{2}$/;
const DISCLOSURE_LIMIT = 500;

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

function optionalHttpUrl(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > 500) return { ok: false };
  const url = safeHttpUrl(trimmed);
  if (!url) return { ok: false };
  return { ok: true, value: url };
}

function optionalNmlsId(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  if (!NMLS_ID.test(trimmed)) return { ok: false };
  return { ok: true, value: trimmed };
}

function optionalColor(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  const hex = parseBrandHex(trimmed);
  if (!hex) return { ok: false };
  return { ok: true, value: hex };
}

function parseStates(value: unknown): { ok: true; value: string[] } | { ok: false } {
  if (!Array.isArray(value) || value.length > 60) return { ok: false };
  const states: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') return { ok: false };
    const code = item.trim().toUpperCase();
    if (!STATE_CODE.test(code)) return { ok: false };
    if (seen.has(code)) continue;
    seen.add(code);
    states.push(code);
  }
  return { ok: true, value: states };
}

function parseDisclosures(
  value: unknown,
  states: readonly string[] | undefined,
): { ok: true; value: Record<string, string> } | { ok: false } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false };
  const allowed = states ? new Set(states) : null;
  const disclosures: Record<string, string> = {};
  for (const [key, line] of Object.entries(value)) {
    const code = key.trim().toUpperCase();
    if (!STATE_CODE.test(code)) continue;
    if (allowed && !allowed.has(code)) continue;
    if (typeof line !== 'string') return { ok: false };
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.length > DISCLOSURE_LIMIT) return { ok: false };
    disclosures[code] = trimmed;
  }
  return { ok: true, value: disclosures };
}

function disclosureRecord(value: Json): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const disclosures: Record<string, string> = {};
  for (const [key, line] of Object.entries(value)) {
    if (typeof line === 'string') disclosures[key] = line;
  }
  return disclosures;
}

export function toLoDraftProfile(row: LoProfileRow): LoDraftProfile {
  return {
    id: row.id,
    slug: row.slug,
    full_name: row.full_name,
    photo_url: row.photo_url,
    title: row.title.trim() || 'Loan Officer',
    logo_url: row.logo_url,
    tagline: row.tagline,
    individual_nmls_id: row.individual_nmls_id,
    company_legal_name: row.company_legal_name,
    company_dba: row.company_dba,
    company_nmls_id: row.company_nmls_id,
    address: row.address,
    phone: row.phone,
    email: row.email,
    preapproval_url: row.preapproval_url,
    preapproval_label: row.preapproval_label ?? null,
    primary_color: row.primary_color,
    licensed_states: row.licensed_states ?? [],
    state_disclosures: disclosureRecord(row.state_disclosures),
    state_license_info: stateLicenseInfoRecord(row.state_license_info),
    equal_housing_variant: isEqualHousingVariant(row.equal_housing_variant) ? row.equal_housing_variant : 'opportunity',
    nmls_manually_verified: row.nmls_manually_verified === true,
    published: row.published === true,
    billing_exempt: row.billing_exempt === true,
    subscription_status: row.subscription_status ?? null,
    hide_powered_by: row.hide_powered_by === true,
    company_attested_at: row.company_attested_at ?? null,
    company_attestation_text: row.company_attestation_text ?? null,
    free_calculator_slug: freeCalculatorSlug(row.free_calculator_slug),
    free_plan_chosen: row.free_plan_chosen === true,
    temporary_authority_states: (row.temporary_authority_states ?? []).filter((code) =>
      (row.licensed_states ?? []).includes(code),
    ),
    nmls_verified_id: row.nmls_verified_id ?? null,
    nmls_check_result: row.nmls_check_result ?? null,
    nmls_checked_at: row.nmls_checked_at ?? null,
    company_domain: row.company_domain ?? null,
    nmls_verified_states: [...(row.nmls_verified_states ?? [])],
    nmls_states_checked_at: row.nmls_states_checked_at ?? null,
    ny_dfs_lo_confirmed_at: row.ny_dfs_lo_confirmed_at ?? null,
    ny_dfs_website_confirmed_at: row.ny_dfs_website_confirmed_at ?? null,
  };
}

/**
 * Fields an LO may save on a draft.
 * nmls_manually_verified, nmls_verified_id, nmls_check_result, published,
 * owner_user_id, id, slug, company_attested_at, and company_attestation_text
 * are ignored.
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

  if ('individual_nmls_id' in record) {
    const parsed = optionalNmlsId(record.individual_nmls_id);
    if (!parsed.ok) return { ok: false, error: 'Enter the individual NMLS ID as digits.' };
    patch.individual_nmls_id = parsed.value;
  }
  if ('company_nmls_id' in record) {
    const parsed = optionalNmlsId(record.company_nmls_id);
    if (!parsed.ok) return { ok: false, error: 'Enter the company NMLS ID as digits.' };
    patch.company_nmls_id = parsed.value;
  }
  if ('photo_url' in record) {
    const parsed = optionalHttpUrl(record.photo_url);
    if (!parsed.ok) return { ok: false, error: 'Enter an http or https photo link, or leave it blank.' };
    patch.photo_url = parsed.value;
  }
  if ('logo_url' in record) {
    const parsed = optionalHttpUrl(record.logo_url);
    if (!parsed.ok) return { ok: false, error: 'Enter an http or https logo link, or leave it blank.' };
    patch.logo_url = parsed.value;
  }
  if ('title' in record) {
    const parsed = optionalString(record.title, 60, false);
    if (!parsed.ok) return { ok: false, error: 'Shorten the job title to 60 characters.' };
    patch.title = parsed.value ?? 'Loan Officer';
  }
  if ('preapproval_url' in record) {
    const parsed = optionalHttpUrl(record.preapproval_url);
    if (!parsed.ok) return { ok: false, error: 'Enter an http or https link, or leave it blank.' };
    patch.preapproval_url = parsed.value;
  }
  if ('preapproval_label' in record) {
    const parsed = parsePreapprovalLabel(record.preapproval_label);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    patch.preapproval_label = parsed.value;
  }
  if ('primary_color' in record) {
    const parsed = optionalColor(record.primary_color);
    if (!parsed.ok) return { ok: false, error: 'Enter a hex color, or leave it blank.' };
    patch.primary_color = parsed.value;
  }
  if ('licensed_states' in record) {
    const parsed = parseStates(record.licensed_states);
    if (!parsed.ok) return { ok: false, error: 'Use two-letter state codes.' };
    patch.licensed_states = parsed.value;
  }
  if ('state_disclosures' in record) {
    const parsed = parseDisclosures(record.state_disclosures, patch.licensed_states);
    if (!parsed.ok) return { ok: false, error: 'Shorten each state licensing line and try again.' };
    patch.state_disclosures = parsed.value;
  }
  if ('state_license_info' in record) {
    const parsed = parseStateLicenseInfo(record.state_license_info, patch.licensed_states);
    if (!parsed.ok) return { ok: false, error: 'Check the state license details and save again.' };
    patch.state_license_info = parsed.value;
  }

  if ('temporary_authority_states' in record) {
    const parsed = parseStates(record.temporary_authority_states);
    if (!parsed.ok) return { ok: false, error: 'Use two-letter state codes.' };
    const licensed = patch.licensed_states ? new Set(patch.licensed_states) : null;
    patch.temporary_authority_states = licensed ? parsed.value.filter((code) => licensed.has(code)) : parsed.value;
  } else if (patch.licensed_states) {
    // Keep the stored subset valid when states change without a temporary-authority list.
    patch.temporary_authority_states = [];
  }

  if ('free_calculator_slug' in record) {
    const slug = record.free_calculator_slug;
    if (typeof slug !== 'string' || !isCatalogCalculatorSlug(slug.trim())) {
      return { ok: false, error: 'Choose one calculator from the list.' };
    }
    patch.free_calculator_slug = slug.trim();
  }

  if ('company_domain' in record) {
    const raw = record.company_domain;
    if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) {
      patch.company_domain = null;
    } else {
      const domain = parseCompanyDomain(raw);
      if (!domain) return { ok: false, error: 'Enter the company website domain, such as example.com.' };
      patch.company_domain = domain;
    }
  }

  if ('ny_dfs_confirm' in record) {
    if (typeof record.ny_dfs_confirm !== 'boolean') return { ok: false, error: 'Check the New York confirmation and save again.' };
    patch.ny_dfs_lo_confirmed_at = record.ny_dfs_confirm ? new Date().toISOString() : null;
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
