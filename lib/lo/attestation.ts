/**
 * Company-approval wording for the Preview & publish step.
 * Sentinel has not signed off on the sentence yet. Keep it in this constant.
 */
export const COMPANY_APPROVAL_ATTESTATION =
  "I confirm my employing company has approved this page and its content, and I'll keep my licensing details current.";

/** Shown in the editor after company or licensing fields change. */
export const COMPANY_ATTESTATION_CLEARED_REASON =
  'Company or licensing details changed. Company approval was cleared, and the page stays private until you confirm it again.';

export interface CompanyAttestationFields {
  company_attested_at: string | null;
  company_attestation_text: string | null;
}

export interface CompanyLicensingFields {
  company_legal_name: string | null;
  company_dba: string | null;
  company_nmls_id: string | null;
  licensed_states: readonly string[] | null;
  /** Temporary-authority states. A change clears the attestation like a state change. */
  temporary_authority_states?: readonly string[] | null;
}

function norm(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function stateKey(states: readonly string[] | null | undefined): string {
  return [...new Set((states ?? []).map((code) => code.trim().toUpperCase()).filter(Boolean))].sort().join('\n');
}

export function companyLicensingKey(value: CompanyLicensingFields): string {
  return JSON.stringify({
    company_legal_name: norm(value.company_legal_name),
    company_dba: norm(value.company_dba),
    company_nmls_id: norm(value.company_nmls_id),
    licensed_states: stateKey(value.licensed_states),
    temporary_authority_states: stateKey(value.temporary_authority_states),
  });
}

/**
 * True when a draft patch changes company legal name, DBA, company NMLS, or
 * licensed states. Omitted keys are unchanged. Blank and null match. State
 * order does not count as a change.
 */
export function companyLicensingChanged(
  previous: CompanyLicensingFields,
  next: Partial<CompanyLicensingFields>,
): boolean {
  const merged: CompanyLicensingFields = {
    company_legal_name: 'company_legal_name' in next ? (next.company_legal_name ?? null) : previous.company_legal_name,
    company_dba: 'company_dba' in next ? (next.company_dba ?? null) : previous.company_dba,
    company_nmls_id: 'company_nmls_id' in next ? (next.company_nmls_id ?? null) : previous.company_nmls_id,
    licensed_states: 'licensed_states' in next ? (next.licensed_states ?? []) : previous.licensed_states,
    temporary_authority_states:
      'temporary_authority_states' in next ? (next.temporary_authority_states ?? []) : previous.temporary_authority_states,
  };
  return companyLicensingKey(previous) !== companyLicensingKey(merged);
}

/** Stored attestation still matches the current wording. */
export function companyAttestationIsCurrent(profile: CompanyAttestationFields): boolean {
  return (
    typeof profile.company_attested_at === 'string' &&
    profile.company_attested_at.trim() !== '' &&
    profile.company_attestation_text === COMPANY_APPROVAL_ATTESTATION
  );
}
