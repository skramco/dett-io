import { stateDisclosureRule } from '@/lib/lo/stateDisclosureRules';

/**
 * Text on the LO's apply button, picked from a fixed list (UDAAP 12 USC 5531,
 * 5536; Reg N 12 CFR 1014.3; VA 10VAC5-160-60(C)(2); OR OAR 441-870-0080(1)(o);
 * NJ N.J.A.C. 3:2-1.4(b)(1); NY 3 NYCRR 38.2(e)(1)). The stored value is the
 * option id. Blank means the default. Every button instance shows the notice
 * from preapprovalNotice() under it.
 */
export type PreapprovalLabelId =
  | 'start_application'
  | 'apply_now'
  | 'apply_with_company'
  | 'get_preapproved'
  | 'get_prequalified'
  | 'talk_about_loan';

export interface PreapprovalLabelOption {
  id: PreapprovalLabelId;
  /** {company} is the company short name. */
  text: string;
  /** Labels that name pre-approval or prequalification get the longer notice. */
  approvalWording: boolean;
}

export const PREAPPROVAL_LABEL_OPTIONS: readonly PreapprovalLabelOption[] = [
  { id: 'start_application', text: 'Start your application', approvalWording: false },
  { id: 'apply_now', text: 'Apply now', approvalWording: false },
  { id: 'apply_with_company', text: 'Apply with {company}', approvalWording: false },
  { id: 'get_preapproved', text: 'Get pre-approved', approvalWording: true },
  { id: 'get_prequalified', text: 'Get prequalified', approvalWording: true },
  { id: 'talk_about_loan', text: 'Talk with me about a loan', approvalWording: false },
];

export const DEFAULT_PREAPPROVAL_LABEL_ID: PreapprovalLabelId = 'start_application';
export const DEFAULT_PREAPPROVAL_LABEL = 'Start your application';

/** Never on the button, whatever the source of the text. */
export const PREAPPROVAL_BANNED_WORDS = /immediate|instant|guarantee|approved|no credit check|lowest/i;

export const PREAPPROVAL_LABEL_ERROR = 'Pick a button label from the list.';

export const PREAPPROVAL_NOTICE_LEAD = 'THIS IS NOT A LOAN APPROVAL.';
export const PREAPPROVAL_NOTICE_REST =
  'Approval requires a completed application, income and asset verification, a credit check, and an appraisal or property evaluation.';
export const APPLY_NOTICE = 'Applying is not an approval or a commitment to lend.';

function option(id: string | null | undefined): PreapprovalLabelOption | null {
  return PREAPPROVAL_LABEL_OPTIONS.find((entry) => entry.id === id) ?? null;
}

/**
 * Parses LO input: an option id, or the exact text of an option without a
 * company name. Blank gives null (the default label). Anything else is refused.
 */
export function parsePreapprovalLabel(value: unknown): { ok: true; value: PreapprovalLabelId | null } | { ok: false; error: string } {
  if (value === null || value === undefined) return { ok: true, value: null };
  if (typeof value !== 'string') return { ok: false, error: PREAPPROVAL_LABEL_ERROR };
  const label = value.replace(/\s+/g, ' ').trim();
  if (!label) return { ok: true, value: null };
  const match = option(label) ?? PREAPPROVAL_LABEL_OPTIONS.find((entry) => entry.text === label) ?? null;
  if (!match) return { ok: false, error: PREAPPROVAL_LABEL_ERROR };
  return { ok: true, value: match.id === DEFAULT_PREAPPROVAL_LABEL_ID ? null : match.id };
}

/** The option for a stored value. Blank, old free text or unknown values give the default. */
export function preapprovalLabelId(stored: string | null | undefined): PreapprovalLabelId {
  const parsed = parsePreapprovalLabel(stored ?? null);
  return parsed.ok && parsed.value ? parsed.value : DEFAULT_PREAPPROVAL_LABEL_ID;
}

/** Company short name for "Apply with ...": the d/b/a when there is one, else the legal name. */
export function companyShortName(legalName: string | null | undefined, dba: string | null | undefined): string {
  const trade = dba?.trim();
  if (trade) return trade;
  return legalName?.trim() || 'my company';
}

export function preapprovalLabelText(id: PreapprovalLabelId, companyShort: string): string {
  const entry = option(id) ?? option(DEFAULT_PREAPPROVAL_LABEL_ID)!;
  return entry.text.replace('{company}', companyShort);
}

/** The text to show for a stored value. */
export function preapprovalLabel(stored: string | null | undefined, companyShort = 'my company'): string {
  return preapprovalLabelText(preapprovalLabelId(stored), companyShort);
}

export interface PreapprovalNotice {
  /** Bold first sentence, or null for the short notice. */
  lead: string | null;
  text: string;
  /** Lead at 14-point bold (VA 10VAC5-160-60(C)(2)). */
  large: boolean;
}

/** Notice shown under every instance of the button. */
export function preapprovalNotice(id: PreapprovalLabelId, states: readonly string[]): PreapprovalNotice {
  const entry = option(id) ?? option(DEFAULT_PREAPPROVAL_LABEL_ID)!;
  if (!entry.approvalWording) return { lead: null, text: APPLY_NOTICE, large: false };
  const large = states.some((code) => stateDisclosureRule(code).preapprovalNotice14pt === true);
  return { lead: PREAPPROVAL_NOTICE_LEAD, text: PREAPPROVAL_NOTICE_REST, large };
}

/** Normalizes a domain the LO typed: host only, lowercase, no www. Null when it is not a domain. */
export function parseCompanyDomain(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let text = value.trim().toLowerCase();
  if (!text) return null;
  text = text.replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/^www\./, '');
  if (text.length > 120) return null;
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(text)) return null;
  return text;
}

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/**
 * Line under the apply button about where it goes (FTC Act Sec. 5; Reg N 1014.3).
 * "Opens on the company's site" only when the URL host is the company domain,
 * a subdomain of it, or a host an admin allowlisted for the company.
 */
export function applyLinkNote(args: {
  url: string;
  companyDomain: string | null | undefined;
  allowedHosts?: readonly string[];
  companyLegalName: string;
  loName: string;
  /** A selected state wants external links to say the visitor is leaving (NV NAC 645B.240). */
  leavingSiteNotice?: boolean;
}): string {
  let host = '';
  try {
    host = new URL(args.url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    host = '';
  }
  const domain = parseCompanyDomain(args.companyDomain ?? null);
  const allowed = (args.allowedHosts ?? []).map((entry) => parseCompanyDomain(entry)).filter((entry): entry is string => !!entry);
  const onCompany = !!host && ((domain !== null && hostMatches(host, domain)) || allowed.some((entry) => hostMatches(host, entry)));
  const note = onCompany ? `Opens on ${args.companyLegalName}'s site.` : `Opens a site chosen by ${args.loName}.`;
  return args.leavingSiteNotice ? `You are leaving this page. ${note}` : note;
}
