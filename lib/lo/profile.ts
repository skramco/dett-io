import { EMBED_CALCULATOR_SLUGS } from '../embed/catalog';
import { companyAttestationIsCurrent } from './attestation';
import type { Json } from '../supabase/types';
import { freeCalculatorSlug, loPlanTier } from './tier';

/**
 * Publish rule for /lo/<slug>. Mirrors lo_profile_is_publishable() in
 * lib/supabase/lo-free-tier.sql. ENG-676: free and paid pages both publish;
 * the plan only limits features. A lapsed paid page does not publish.
 * NMLS verification is never skipped: Dett.io approves each NMLS ID by hand
 * from /admin, which sets nmls_verified_id. The automated check in
 * lib/lo/nmlsCheck.ts is kept for later and is not called today.
 * nmls_manually_verified stays as a support override.
 * published is a separate owner action and defaults to false.
 * The public NMLS Consumer Access site is never scraped or fetched. The
 * check uses a licensed feed, and the page links to the public record.
 */
export const AFFORDABILITY_CALCULATOR_SLUG = 'affordability';

export const EQUAL_HOUSING_VARIANTS = ['opportunity', 'lender'] as const;

export type EqualHousingVariant = (typeof EQUAL_HOUSING_VARIANTS)[number];

const STATE_CODE = /^[A-Z]{2}$/;

export function isCatalogCalculatorSlug(slug: string): boolean {
  return (EMBED_CALCULATOR_SLUGS as readonly string[]).includes(slug);
}

/** Automated match on the current NMLS ID, or the support override. Mirrors lo_profile_nmls_verified(). */
export function loNmlsVerified(profile: {
  nmls_manually_verified: boolean | null | undefined;
  nmls_verified_id?: string | null;
  individual_nmls_id: string | null;
}): boolean {
  if (profile.nmls_manually_verified === true) return true;
  const verified = profile.nmls_verified_id?.trim();
  return Boolean(verified) && verified === (profile.individual_nmls_id ?? '').trim();
}

export interface LoProfilePublishFields {
  /** Support override. */
  nmls_manually_verified: boolean;
  /** Set by the automated NMLS check. Must equal individual_nmls_id. */
  nmls_verified_id?: string | null;
  /** Owner action. A verified complete draft stays private until this is true. */
  published: boolean;
  /** Seeded sample pages stay public without a Stripe subscription. */
  billing_exempt: boolean;
  /** Stripe subscription status. `active` is the paid plan. Null is the free plan. */
  subscription_status: string | null;
  /** The LO chose the free plan after a paid subscription. Without it an ended subscription is lapsed. */
  free_plan_chosen?: boolean | null;
  /** Free plan: the one calculator shown. Required to publish on the free plan. */
  free_calculator_slug?: string | null;
  /** States in licensed_states where the LO works under temporary authority. Never labeled licensed. */
  temporary_authority_states?: readonly string[] | null;
  full_name: string | null;
  individual_nmls_id: string | null;
  company_legal_name: string | null;
  company_nmls_id: string | null;
  address: string | null;
  phone: string | null;
  licensed_states: readonly string[] | null;
  state_disclosures: Json;
  /** Set by the publish route. Null until the owner attests. */
  company_attested_at: string | null;
  /** Exact sentence stored with company_attested_at. */
  company_attestation_text: string | null;
  /** Company website domain for the apply link note. Required to publish. */
  company_domain?: string | null;
  /** States an admin checked on NMLS Consumer Access. Every selected state must be here to publish. */
  nmls_verified_states?: readonly string[] | null;
  /** An admin accepted the New York DFS website confirmation. Needed when New York is selected. */
  ny_dfs_website_confirmed_at?: string | null;
}

/** Selected states an admin has not verified on NMLS yet. */
export function unverifiedStates(profile: Pick<LoProfilePublishFields, 'licensed_states' | 'nmls_verified_states'>): string[] {
  const verified = new Set(profile.nmls_verified_states ?? []);
  return (profile.licensed_states ?? []).filter((code) => !verified.has(code));
}

/** New York is selected without an admin-accepted DFS website confirmation. */
export function newYorkBlocked(profile: Pick<LoProfilePublishFields, 'licensed_states' | 'ny_dfs_website_confirmed_at'>): boolean {
  return (profile.licensed_states ?? []).includes('NY') && !filled(profile.ny_dfs_website_confirmed_at ?? null);
}

/** Active Stripe subscription, or a seeded sample that does not bill. Paid features only; free pages publish too. */
export function loSubscriptionAllowsPublish(profile: {
  billing_exempt: boolean;
  subscription_status: string | null;
}): boolean {
  return profile.billing_exempt === true || profile.subscription_status === 'active';
}

export interface PublishChecklistItem {
  id: string;
  label: string;
  met: boolean;
}

export interface LoCalculatorPick {
  calculator_slug: string;
  sort_order: number;
}

function filled(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim() !== '';
}

function disclosureLines(value: Json): { [key: string]: Json | undefined } | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return value;
}

function statesAreListable(profile: LoProfilePublishFields): boolean {
  const states = profile.licensed_states ?? [];
  if (states.length === 0) return false;
  const seen = new Set<string>();
  for (const code of states) {
    if (!STATE_CODE.test(code) || seen.has(code)) return false;
    seen.add(code);
  }
  return true;
}

function disclosuresCoverStates(profile: LoProfilePublishFields): boolean {
  if (!statesAreListable(profile)) return false;
  const lines = disclosureLines(profile.state_disclosures);
  if (!lines) return false;
  for (const code of profile.licensed_states ?? []) {
    const line = lines[code];
    if (typeof line !== 'string' || line.trim() === '') return false;
  }
  return true;
}

function temporaryAuthorityIsSubset(profile: LoProfilePublishFields): boolean {
  const states = new Set(profile.licensed_states ?? []);
  return (profile.temporary_authority_states ?? []).every((code) => states.has(code));
}

function planChecklist(profile: LoProfilePublishFields): PublishChecklistItem[] {
  const tier = loPlanTier(profile);
  if (tier === 'lapsed') {
    return [{ id: 'plan', label: 'Plan is active, or you switched to the free plan', met: false }];
  }
  if (tier === 'free') {
    return [{ id: 'free_calculator', label: 'Your free calculator is chosen', met: freeCalculatorSlug(profile.free_calculator_slug) !== null }];
  }
  return [];
}

/** Items the owner must finish before Publish turns the page on. */
export function loProfilePublishChecklist(
  profile: LoProfilePublishFields,
  picks: readonly LoCalculatorPick[],
): PublishChecklistItem[] {
  return [
    {
      id: 'nmls',
      label: 'NMLS ID is approved by Dett.io',
      met: loNmlsVerified(profile),
    },
    ...planChecklist(profile),
    { id: 'full_name', label: 'Name', met: filled(profile.full_name) },
    { id: 'individual_nmls_id', label: 'Individual NMLS ID', met: filled(profile.individual_nmls_id) },
    { id: 'company_legal_name', label: 'Company legal name', met: filled(profile.company_legal_name) },
    { id: 'company_nmls_id', label: 'Company NMLS ID', met: filled(profile.company_nmls_id) },
    { id: 'company_domain', label: 'Company website domain', met: filled(profile.company_domain ?? null) },
    { id: 'address', label: 'Company office address', met: filled(profile.address) },
    { id: 'phone', label: 'Business phone', met: filled(profile.phone) },
    { id: 'states', label: 'At least one state', met: statesAreListable(profile) && temporaryAuthorityIsSubset(profile) },
    {
      id: 'states_verified',
      label: 'Dett.io checked every state on your NMLS record',
      met: statesAreListable(profile) && unverifiedStates(profile).length === 0,
    },
    ...((profile.licensed_states ?? []).includes('NY')
      ? [{ id: 'new_york', label: 'New York DFS website approval is confirmed', met: !newYorkBlocked(profile) }]
      : []),
    {
      id: 'disclosures',
      label: 'License details for every state',
      met: disclosuresCoverStates(profile),
    },
    {
      id: 'affordability',
      label: 'Affordability stays first',
      met: picksIncludeAffordabilityFirst(picks),
    },
    {
      id: 'company_attestation',
      label: 'Company approval is confirmed',
      met: companyAttestationIsCurrent(profile),
    },
  ];
}

/**
 * Verification, required fields, disclosures, Affordability, and the company
 * attestation. Free pages qualify. Does not look at the published flag.
 */
export function isLoProfileReadyToPublish(
  profile: LoProfilePublishFields,
  picks: readonly LoCalculatorPick[],
): boolean {
  return loProfilePublishChecklist(profile, picks).every((item) => item.met);
}

/** Affordability is required and locked at sort_order 0. Other slugs sort after it. */
export function picksIncludeAffordabilityFirst(picks: readonly LoCalculatorPick[]): boolean {
  let affordabilityAtZero = false;
  for (const pick of picks) {
    if (!isCatalogCalculatorSlug(pick.calculator_slug)) return false;
    if (!Number.isInteger(pick.sort_order)) return false;
    if (pick.calculator_slug === AFFORDABILITY_CALCULATOR_SLUG) {
      if (pick.sort_order !== 0 || affordabilityAtZero) return false;
      affordabilityAtZero = true;
      continue;
    }
    if (pick.sort_order <= 0) return false;
  }
  return affordabilityAtZero;
}

export function isLoProfilePublishable(
  profile: LoProfilePublishFields,
  picks: readonly LoCalculatorPick[],
): boolean {
  return profile.published === true && isLoProfileReadyToPublish(profile, picks);
}
