import { EMBED_CALCULATOR_SLUGS } from '../embed/catalog';
import { companyAttestationIsCurrent } from './attestation';
import type { Json } from '../supabase/types';

/**
 * Publish rule for /lo/<slug>. Mirrors lo_profile_is_publishable() in
 * lib/supabase/lo-free-tier.sql. ENG-676: free and paid pages both publish;
 * the plan only limits features. NMLS verification is never skipped: the
 * one-time automated check (lib/lo/nmlsCheck.ts) sets nmls_verified_id, and
 * nmls_manually_verified stays as the support override.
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
  /** Stripe subscription status. Only `active` publishes a non-exempt page. */
  subscription_status: string | null;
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

/** Items the owner must finish before Publish turns the page on. */
export function loProfilePublishChecklist(
  profile: LoProfilePublishFields,
  picks: readonly LoCalculatorPick[],
): PublishChecklistItem[] {
  return [
    {
      id: 'nmls',
      label: 'NMLS ID is verified',
      met: loNmlsVerified(profile),
    },
    { id: 'full_name', label: 'Name', met: filled(profile.full_name) },
    { id: 'individual_nmls_id', label: 'Individual NMLS ID', met: filled(profile.individual_nmls_id) },
    { id: 'company_legal_name', label: 'Company legal name', met: filled(profile.company_legal_name) },
    { id: 'company_nmls_id', label: 'Company NMLS ID', met: filled(profile.company_nmls_id) },
    { id: 'address', label: 'Address', met: filled(profile.address) },
    { id: 'phone', label: 'Phone', met: filled(profile.phone) },
    { id: 'states', label: 'At least one licensed state', met: statesAreListable(profile) },
    {
      id: 'disclosures',
      label: 'A disclosure line for every licensed state',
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
