import { cache } from 'react';
import type { LoCalculatorPick } from './profile';
import { toPublicLoProfile, type LoProfileRow, type PublicLoProfile } from './publicProfile';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Load one profile with the anon Supabase client.
 * RLS already hides unverified and incomplete rows. The publish helper runs
 * again so a row that should not be public still becomes a 404.
 */
export const getPublishableLoProfile = cache(async (slug: string): Promise<PublicLoProfile | null> => {
  if (!SLUG.test(slug)) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Supabase anon client is not configured');
  }

  const { supabase } = await import('@/lib/supabase/client');
  const { data: row, error } = await supabase
    .from('lo_profiles')
    .select(
      'id, slug, full_name, photo_url, tagline, individual_nmls_id, company_legal_name, company_dba, company_nmls_id, address, phone, email, preapproval_url, primary_color, licensed_states, state_disclosures, nmls_manually_verified',
    )
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load loan officer profile: ${error.message}`);
  }
  if (!row) return null;

  const { data: pickRows, error: picksError } = await supabase
    .from('lo_profile_calculators')
    .select('calculator_slug, sort_order')
    .eq('profile_id', row.id);

  if (picksError) {
    throw new Error(`Could not load loan officer calculators: ${picksError.message}`);
  }

  const picks: LoCalculatorPick[] = (pickRows ?? []).map((pick) => ({
    calculator_slug: pick.calculator_slug,
    sort_order: pick.sort_order,
  }));

  const profileRow: LoProfileRow = {
    slug: row.slug,
    full_name: row.full_name,
    photo_url: row.photo_url,
    tagline: row.tagline,
    individual_nmls_id: row.individual_nmls_id,
    company_legal_name: row.company_legal_name,
    company_dba: row.company_dba,
    company_nmls_id: row.company_nmls_id,
    address: row.address,
    phone: row.phone,
    email: row.email,
    preapproval_url: row.preapproval_url,
    primary_color: row.primary_color,
    licensed_states: row.licensed_states,
    state_disclosures: row.state_disclosures,
    nmls_manually_verified: row.nmls_manually_verified,
  };

  return toPublicLoProfile(profileRow, picks);
});
