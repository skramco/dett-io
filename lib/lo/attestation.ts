/**
 * Company-approval wording for the Preview & publish step. First sentence from
 * the Dec 2026 compliance review (A.R.S. 6-991.02(N)(2); WAC 208-620-622(5)).
 * The second sentence replaces a monthly NMLS re-check (Mark's decision).
 * Changing this text makes every stored attestation stale.
 */
export const COMPANY_APPROVAL_ATTESTATION =
  'I confirm my employing company reviewed and approved this page, its state licensing lines and its apply link, and I will update them if anything changes. I will keep my licenses, states and company details on this page matching my NMLS record, and I will update or unpublish this page as soon as any of them changes.';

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
  /** Ad content that also clears the attestation when it changes (Dec 2026 review, A9). */
  state_license_info?: unknown;
  preapproval_url?: string | null;
  preapproval_label?: string | null;
  equal_housing_variant?: string | null;
  address?: string | null;
  phone?: string | null;
  company_domain?: string | null;
}

/** Keys that clear company approval when they change. */
export const ATTESTATION_RESET_KEYS = [
  'company_legal_name',
  'company_dba',
  'company_nmls_id',
  'licensed_states',
  'temporary_authority_states',
  'state_license_info',
  'preapproval_url',
  'preapproval_label',
  'equal_housing_variant',
  'address',
  'phone',
  'company_domain',
] as const satisfies readonly (keyof CompanyLicensingFields)[];

/** Stable JSON with sorted object keys, so key order never counts as a change. */
function stableJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined && item !== '')
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    if (entries.length === 0) return 'null';
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(',')}}`;
  }
  if (typeof value === 'string') return JSON.stringify(value.trim());
  return JSON.stringify(value);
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
    state_license_info: stableJson(value.state_license_info ?? null),
    preapproval_url: norm(value.preapproval_url),
    preapproval_label: norm(value.preapproval_label),
    equal_housing_variant: norm(value.equal_housing_variant) || 'opportunity',
    address: norm(value.address),
    phone: norm(value.phone),
    company_domain: norm(value.company_domain).toLowerCase(),
  });
}

/**
 * True when a draft patch changes any ATTESTATION_RESET_KEYS field. Omitted
 * keys are unchanged. Blank and null match. State order and JSON key order do
 * not count as a change.
 */
export function companyLicensingChanged(
  previous: CompanyLicensingFields,
  next: Partial<CompanyLicensingFields>,
): boolean {
  const merged: Record<string, unknown> = { ...previous };
  for (const key of ATTESTATION_RESET_KEYS) {
    if (key in next) merged[key] = next[key] ?? null;
  }
  return companyLicensingKey(previous) !== companyLicensingKey(merged as unknown as CompanyLicensingFields);
}

/** Stored attestation still matches the current wording. */
export function companyAttestationIsCurrent(profile: CompanyAttestationFields): boolean {
  return (
    typeof profile.company_attested_at === 'string' &&
    profile.company_attested_at.trim() !== '' &&
    profile.company_attestation_text === COMPANY_APPROVAL_ATTESTATION
  );
}
