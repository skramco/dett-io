import { EMBED_CALCULATOR_SLUGS } from '../embed/catalog';
import type { Json } from '../supabase/types';

/**
 * Publish rule for /lo/<slug>. Mirrors lo_profile_is_publishable() in
 * lib/supabase/schema.sql. Automated NMLS checks and setup-UI gating are step 2.
 */
export const AFFORDABILITY_CALCULATOR_SLUG = 'affordability';

export const EQUAL_HOUSING_VARIANTS = ['opportunity', 'lender'] as const;

export type EqualHousingVariant = (typeof EQUAL_HOUSING_VARIANTS)[number];

const STATE_CODE = /^[A-Z]{2}$/;

export function isCatalogCalculatorSlug(slug: string): boolean {
  return (EMBED_CALCULATOR_SLUGS as readonly string[]).includes(slug);
}

export interface LoProfilePublishFields {
  nmls_manually_verified: boolean;
  full_name: string | null;
  individual_nmls_id: string | null;
  company_legal_name: string | null;
  company_nmls_id: string | null;
  address: string | null;
  phone: string | null;
  licensed_states: readonly string[] | null;
  state_disclosures: Json;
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

function disclosuresAreComplete(profile: LoProfilePublishFields): boolean {
  if (profile.nmls_manually_verified !== true) return false;
  if (!filled(profile.full_name)) return false;
  if (!filled(profile.individual_nmls_id)) return false;
  if (!filled(profile.company_legal_name)) return false;
  if (!filled(profile.company_nmls_id)) return false;
  if (!filled(profile.address)) return false;
  if (!filled(profile.phone)) return false;

  const states = profile.licensed_states ?? [];
  if (states.length === 0) return false;

  const lines = disclosureLines(profile.state_disclosures);
  if (!lines) return false;

  const seen = new Set<string>();
  for (const code of states) {
    if (!STATE_CODE.test(code) || seen.has(code)) return false;
    seen.add(code);
    const line = lines[code];
    if (typeof line !== 'string' || line.trim() === '') return false;
  }
  return true;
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
  return disclosuresAreComplete(profile) && picksIncludeAffordabilityFirst(picks);
}
