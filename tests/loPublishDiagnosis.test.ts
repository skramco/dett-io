import { describe, expect, it } from 'vitest';
import { PUBLISH_BLOCKED_ERROR, setLoPublished, type ClaimStore } from '../lib/lo/auth/claim';
import { diagnoseSavedProfile } from '../lib/lo/auth/publishDiagnosis';
import { publishCheckStep } from '../components/lo/LoEditor';
import { LoPublishBlockedError } from '../lib/lo/auth/claim';

const row = {
  id: 'p1',
  nmls_manually_verified: true,
  nmls_verified_id: null,
  individual_nmls_id: '1',
  full_name: 'Casey',
  company_legal_name: 'Co',
  company_nmls_id: '2',
  address: 'a',
  phone: 'p',
  licensed_states: ['TX'],
  state_disclosures: { TX: 'x' },
  billing_exempt: false,
  subscription_status: null,
  free_plan_chosen: false,
  free_calculator_slug: 'affordability',
  company_attested_at: 'now',
  company_attestation_text: 'text',
  temporary_authority_states: [],
} as never;

describe('publish refusal names what is missing', () => {
  it('names a database rule that failed and a missing database update', async () => {
    const results: Record<string, { data: unknown; error: { message: string } | null }> = {
      lo_profile_nmls_verified: { data: true, error: null },
      lo_profile_fields_ready: { data: true, error: null },
      lo_profile_review_ready: { data: null, error: { message: 'Could not find the function public.lo_profile_review_ready in the schema cache' } },
      lo_profile_has_affordability_first: { data: false, error: null },
      lo_profile_plan_ready: { data: true, error: null },
    };
    const checks = await diagnoseSavedProfile(async (fn) => results[fn], row);
    expect(checks.filter((item) => !item.met).map((item) => item.id)).toEqual(['db_update', 'affordability']);
  });

  it('returns the failed items when the database refuses', async () => {
    const store = {
      async ownedProfile() {
        return { id: 'p1', licensed_states: [], temporary_authority_states: [], state_license_info: {} } as never;
      },
      async loadPicks() {
        return [];
      },
      async setPublished() {
        throw new LoPublishBlockedError();
      },
      async diagnosePublish() {
        return [{ id: 'company_domain', label: 'Company website domain', met: false }];
      },
    } as unknown as ClaimStore;
    const result = await setLoPublished('u', { published: false }, store);
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: PUBLISH_BLOCKED_ERROR, checks: [{ id: 'company_domain' }] });
  });

  it('links each item to the step that fixes it', () => {
    expect(publishCheckStep('company_domain')).toBe('profile');
    expect(publishCheckStep('free_calculator')).toBe('calculators');
    expect(publishCheckStep('company_attestation')).toBe('preview');
    expect(publishCheckStep('plan')).toBe('plan');
  });
});
