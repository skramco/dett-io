import { companyDisplayName } from '@/lib/lo/display';

/**
 * Same ceiling as DISCLOSURE_LIMIT in lib/lo/auth/slugClaim.ts.
 * A draft longer than this cannot be saved.
 */
export const LICENSING_LINE_MAX = 500;

const NMLS_ID = /^\d{1,12}$/;

export interface LicensingLineFields {
  fullName: string;
  companyLegalName: string;
  companyDba?: string | null;
  companyNmlsId: string;
  individualNmlsId: string;
}

function trimmedNmls(value: string): string | null {
  const trimmed = value.trim();
  return NMLS_ID.test(trimmed) ? trimmed : null;
}

/**
 * Generic per-state licensing line from fields the loan officer already entered.
 * The company name includes a DBA only through companyDisplayName.
 * No state regulator is named: this module does not cite a statute or an
 * official regulator site, and it does not read NMLS Consumer Access.
 * Returns null when a required field is missing or the line would exceed
 * LICENSING_LINE_MAX, so a draft never inserts blanks or an unsavable line.
 */
export function licensingLineDraft(
  fields: LicensingLineFields,
  stateName: string,
  options: { temporaryAuthority?: boolean } = {},
): string | null {
  const fullName = fields.fullName.trim();
  const legalName = fields.companyLegalName.trim();
  const state = stateName.trim();
  const companyNmlsId = trimmedNmls(fields.companyNmlsId);
  const individualNmlsId = trimmedNmls(fields.individualNmlsId);
  if (!fullName || !legalName || !state || !companyNmlsId || !individualNmlsId) return null;

  const company = companyDisplayName(legalName, fields.companyDba);
  // A temporary-authority state is never called licensed.
  const status = options.temporaryAuthority ? `operating under temporary authority in ${state}` : `licensed in ${state}`;
  const line = `${company} (NMLS ID ${companyNmlsId}). ${fullName} (NMLS ID ${individualNmlsId}), ${status}.`;
  if (line.length > LICENSING_LINE_MAX) return null;
  return line;
}

/** Name and NMLS id fields required before a draft can be written. */
export function licensingLineFieldsReady(fields: LicensingLineFields): boolean {
  return Boolean(
    fields.fullName.trim() &&
      fields.companyLegalName.trim() &&
      trimmedNmls(fields.companyNmlsId) &&
      trimmedNmls(fields.individualNmlsId),
  );
}
