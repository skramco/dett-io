import type { Database } from '@/lib/supabase/types';

type ProfileRow = Database['public']['Tables']['lo_profiles']['Row'];
export type Rpc = (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;

/**
 * Runs each database publish rule on the saved row so a refusal can name the
 * rule that failed. A missing function means a SQL update has not been run.
 */
export async function diagnoseSavedProfile(rpc: Rpc, row: ProfileRow): Promise<{ id: string; label: string; met: boolean }[]> {
  async function check(fn: string, args: Record<string, unknown>): Promise<boolean | 'missing'> {
    const { data, error } = await rpc(fn, args);
    if (error) return /function|does not exist|schema cache/i.test(error.message) ? 'missing' : false;
    return data === true;
  }
  const extra = row as ProfileRow & { company_domain?: string | null; ny_dfs_lo_confirmed_at?: string | null };
  const nmls = await check('lo_profile_nmls_verified', {
    p_manually_verified: row.nmls_manually_verified,
    p_verified_id: row.nmls_verified_id,
    p_individual_nmls_id: row.individual_nmls_id,
  });
  const fields = await check('lo_profile_fields_ready', {
    p_nmls_manually_verified: nmls === true,
    p_full_name: row.full_name,
    p_individual_nmls_id: row.individual_nmls_id,
    p_company_legal_name: row.company_legal_name,
    p_company_nmls_id: row.company_nmls_id,
    p_address: row.address,
    p_phone: row.phone,
    p_licensed_states: row.licensed_states,
    p_state_disclosures: row.state_disclosures,
  });
  const review = await check('lo_profile_review_ready', {
    p_licensed_states: row.licensed_states,
    p_company_domain: extra.company_domain ?? null,
    p_ny_dfs_lo_confirmed_at: extra.ny_dfs_lo_confirmed_at ?? null,
  });
  const affordability = await check('lo_profile_has_affordability_first', { target_id: row.id });
  const plan = await check('lo_profile_plan_ready', {
    p_billing_exempt: row.billing_exempt,
    p_subscription_status: row.subscription_status,
    p_free_plan_chosen: row.free_plan_chosen,
    p_free_calculator_slug: row.free_calculator_slug,
  });
  return [
    { id: 'nmls', label: 'NMLS ID is approved by Dett.io', met: nmls === true },
    {
      id: 'db_fields',
      label: 'Saved profile: name, NMLS IDs, company, office address, phone, and a footer line for every state',
      met: nmls !== true || fields === true,
    },
    review === 'missing'
      ? { id: 'db_update', label: 'Dett.io database update 7 has not been run yet', met: false }
      : { id: 'company_domain', label: 'Company website domain (and the New York confirmation if you list New York)', met: review === true },
    { id: 'affordability', label: 'Affordability calculator is saved first', met: affordability === true },
    { id: 'plan', label: 'Plan is active, or your free calculator is chosen', met: plan === true },
    {
      id: 'company_attestation',
      label: 'Company approval is confirmed',
      met: Boolean(row.company_attested_at) && Boolean(row.company_attestation_text?.trim()),
    },
  ];
}
