import {
  applyLinkNote,
  companyShortName,
  preapprovalLabelId,
  preapprovalLabelText,
  preapprovalNotice,
  type PreapprovalNotice,
} from '@/lib/lo/preapprovalLabel';
import { stateDisclosureRule } from '@/lib/lo/stateDisclosureRules';
import { showPoweredBy } from '@/lib/lo/entitlements';
import { loNmlsVerified, type EqualHousingVariant } from '@/lib/lo/profile';
import { loHasFeature, loPlanTier, loTierCanPublish, type LoPlanTier } from '@/lib/lo/tier';
import type { Json } from '@/lib/supabase/types';
import {
  compactStateFooter,
  companyContactLine,
  stateDisclosureText,
  texasNoticeFor,
  stateLicenseInfoRecord,
  type CompactStateFooter,
  type StateFooterInput,
} from '@/lib/lo/stateFooter';
import { BRAND_COLOR_FALLBACK, parseBrandHex } from '@/lib/theme/contrast';

const LO_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATE_CODE = /^[A-Z]{2}$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const NMLS_CONSUMER_ACCESS_INDIVIDUAL =
  'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/';

export const NMLS_CONSUMER_ACCESS_COMPANY =
  'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/';

export function isLoSlug(slug: string): boolean {
  return LO_SLUG.test(slug);
}

function filled(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

export interface LoProfileHeaderSource {
  nmls_manually_verified: boolean;
  /** Set by the automated NMLS check. */
  nmls_verified_id?: string | null;
  /** Free plan pick. */
  free_calculator_slug?: string | null;
  free_plan_chosen?: boolean | null;
  /** States in licensed_states worked under temporary authority. Never labeled licensed. */
  temporary_authority_states?: readonly string[] | null;
  published: boolean;
  billing_exempt: boolean;
  subscription_status: string | null;
  /** Set from the subscription. Owners cannot edit it. */
  hide_powered_by?: boolean;
  full_name: string | null;
  photo_url: string | null;
  title?: string | null;
  logo_url?: string | null;
  tagline: string | null;
  individual_nmls_id: string | null;
  company_legal_name: string | null;
  company_dba: string | null;
  company_nmls_id: string | null;
  phone: string | null;
  email: string | null;
  preapproval_url: string | null;
  preapproval_label?: string | null;
  primary_color: string | null;
  licensed_states: readonly string[] | null;
  address: string | null;
  state_disclosures: Json;
  /** Per-state license details for the generated footer lines. */
  state_license_info?: Json | null;
  equal_housing_variant: EqualHousingVariant;
  /** Company website domain, for the apply link note. */
  company_domain?: string | null;
  /**
   * States an admin checked on NMLS Consumer Access. Public pages show only
   * these. Undefined (older rows, tests) means not tracked: every selected state shows.
   */
  nmls_verified_states?: readonly string[] | null;
}

export interface ApplyButton {
  url: string;
  label: string;
  /** Shown under every instance of the button. */
  notice: PreapprovalNotice;
  /** Where the link opens. */
  linkNote: string;
}

export interface PublicLoProfile {
  fullName: string;
  photoUrl: string | null;
  /** Role line. Defaults to Loan Officer when the profile has no title. */
  title: string;
  logoUrl: string | null;
  initials: string;
  companyLine: string;
  companyLegalName: string;
  tagline: string | null;
  /** Individual NMLS ID, trimmed but otherwise as stored (leading zeros kept). */
  nmlsId: string;
  nmlsUrl: string;
  companyNmlsId: string | null;
  companyNmlsUrl: string | null;
  /** Licensed state codes, in stored order. Temporary-authority states are not here. */
  licensedStates: string[];
  /** States worked under temporary authority. Shown apart and never called licensed. */
  temporaryAuthorityStates: string[];
  /** Footer line for every selected state (licensed and temporary authority), in stored order. */
  stateDisclosureLines: StateDisclosureLine[];
  /**
   * Footer built from the state rules, with the company and NMLS IDs written once.
   * Null when a state still needs a field; the footer then shows stateDisclosureLines.
   */
  stateFooter: CompactStateFooter | null;
  /** Texas SML consumer notice for the picked license type, or null (7 TAC 56.200(c), 57.200(c)). */
  texasNotice: string | null;
  /** "{company}{, d/b/a DBA}, {office address}, {phone}." on every page and flyer. Empty while a part is missing. */
  companyContactLine: string;
  address: string;
  equalHousingVariant: EqualHousingVariant;
  phone: string | null;
  phoneHref: string | null;
  email: string | null;
  emailHref: string | null;
  preapprovalUrl: string | null;
  /** Apply button text from the fixed list. Default "Start your application". */
  preapprovalLabel: string;
  /** Apply button with its notice and link note, or null without an apply link. */
  apply: ApplyButton | null;
  primaryColor: string;
  /** False only when Remove branding is on an active subscription. Always true on free pages. */
  showPoweredBy: boolean;
  /** free, paid, lapsed or exempt. Paid features are off on free pages. */
  plan: LoPlanTier;
  /** Borrower save and share, and the opt-in lead email that rides on it. */
  canShare: boolean;
}

export function isRenderableLoProfile(profile: LoProfileHeaderSource): boolean {
  if (profile.published !== true) return false;
  if (!loTierCanPublish(loPlanTier(profile))) return false;
  if (!loNmlsVerified(profile)) return false;
  if (!filled(profile.full_name)) return false;
  if (!filled(profile.individual_nmls_id)) return false;
  if (!filled(profile.company_legal_name)) return false;
  if (!filled(profile.phone)) return false;
  const states = profile.licensed_states ?? [];
  if (states.length === 0) return false;
  return states.every((code) => STATE_CODE.test(code));
}

export function companyDisplayName(legalName: string, dba: string | null | undefined): string {
  const legal = legalName.trim();
  const trade = dba?.trim();
  if (!trade) return legal;
  return `${legal}, DBA ${trade}`;
}

export function jobTitle(value: string | null | undefined): string {
  if (!filled(value)) return 'Loan Officer';
  return value.trim().slice(0, 60);
}

export function nameInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Link to this id's NMLS Consumer Access record. The id is not reformatted. */
export function nmlsConsumerAccessUrl(nmlsId: string): string {
  return `${NMLS_CONSUMER_ACCESS_INDIVIDUAL}${encodeURIComponent(nmlsId.trim())}`;
}

/** Link to this company's NMLS Consumer Access record. The id is not reformatted. */
export function nmlsCompanyConsumerAccessUrl(nmlsId: string): string {
  return `${NMLS_CONSUMER_ACCESS_COMPANY}${encodeURIComponent(nmlsId.trim())}`;
}

export interface StateDisclosureLine {
  code: string;
  text: string;
}

/**
 * Licensing lines for states the profile names. When `generate` is given, the
 * line comes from the state rules (lib/lo/stateFooter.ts); the stored text is
 * only a fallback for pages saved before the rules existed.
 * Extra keys, blank lines, and non-strings are left out. Order follows the profile.
 */
export function stateDisclosureLines(
  licensedStates: readonly string[] | null | undefined,
  disclosures: Json | null | undefined,
  generate?: StateFooterInput,
): StateDisclosureLine[] {
  if (!licensedStates) return [];
  const stored =
    typeof disclosures === 'object' && disclosures !== null && !Array.isArray(disclosures) ? disclosures : null;
  if (!stored && !generate) return [];
  const lines: StateDisclosureLine[] = [];
  const seen = new Set<string>();
  for (const code of licensedStates) {
    if (!STATE_CODE.test(code) || seen.has(code)) continue;
    seen.add(code);
    const generated = generate ? stateDisclosureText(generate, code) : null;
    const text = generated ?? stored?.[code];
    if (typeof text !== 'string') continue;
    const trimmed = text.trim();
    if (!trimmed) continue;
    lines.push({ code, text: trimmed });
  }
  return lines;
}

/** States to show: on a public page, only those an admin verified on NMLS. */
export function displayStates(profile: LoProfileHeaderSource, publicPage: boolean): string[] {
  const states = (profile.licensed_states ?? []).filter((code) => STATE_CODE.test(code));
  // Seeded sample pages are fictional; they have no NMLS record to check.
  if (!publicPage || profile.nmls_verified_states === undefined || profile.billing_exempt === true) return states;
  const verified = new Set(profile.nmls_verified_states ?? []);
  return states.filter((code) => verified.has(code));
}

function complianceFields(
  profile: LoProfileHeaderSource,
  states: readonly string[],
  allowedApplyHosts: readonly string[],
): Pick<
  PublicLoProfile,
  'stateDisclosureLines' | 'stateFooter' | 'texasNotice' | 'companyContactLine' | 'preapprovalUrl' | 'preapprovalLabel' | 'apply'
> {
  const input = footerInput(profile);
  const labelId = preapprovalLabelId(profile.preapproval_label);
  const label = preapprovalLabelText(labelId, companyShortName(profile.company_legal_name, profile.company_dba));
  const url = safeHttpUrl(profile.preapproval_url);
  const companyLegalName = filled(profile.company_legal_name) ? profile.company_legal_name.trim() : 'the company';
  const loName = filled(profile.full_name) ? profile.full_name.trim() : 'the loan officer';
  return {
    stateDisclosureLines: stateDisclosureLines(states, profile.state_disclosures, input),
    stateFooter: compactStateFooter(input, states),
    texasNotice: texasNoticeFor(input, states),
    companyContactLine: companyContactLine(input),
    preapprovalUrl: url,
    preapprovalLabel: label,
    apply: url
      ? {
          url,
          label,
          notice: preapprovalNotice(labelId, states),
          linkNote: applyLinkNote({
            url,
            companyDomain: profile.company_domain,
            allowedHosts: allowedApplyHosts,
            companyLegalName,
            loName,
            leavingSiteNotice: states.some((code) => stateDisclosureRule(code).leavingSiteNotice === true),
          }),
        }
      : null,
  };
}

function footerInput(profile: LoProfileHeaderSource): StateFooterInput {
  return {
    full_name: profile.full_name,
    company_legal_name: profile.company_legal_name,
    company_dba: profile.company_dba,
    company_nmls_id: profile.company_nmls_id,
    individual_nmls_id: profile.individual_nmls_id,
    address: profile.address,
    phone: profile.phone,
    temporary_authority_states: profile.temporary_authority_states ?? [],
    state_license_info: stateLicenseInfoRecord(profile.state_license_info),
  };
}

export function phoneTelHref(phone: string | null | undefined): string | null {
  if (!filled(phone)) return null;
  const digits = phone.replace(/[^\d+]/g, '');
  if (!digits) return null;
  return `tel:${digits}`;
}

export function emailMailtoHref(email: string | null | undefined): string | null {
  if (!filled(email)) return null;
  const trimmed = email.trim();
  if (!EMAIL.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

/** http(s) URLs only, so a stored value cannot become a script URL. */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!filled(value)) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function stateFields(
  profile: LoProfileHeaderSource,
  states: readonly string[],
): Pick<PublicLoProfile, 'licensedStates' | 'temporaryAuthorityStates'> {
  const temporary = new Set(profile.temporary_authority_states ?? []);
  return {
    licensedStates: states.filter((code) => !temporary.has(code)),
    temporaryAuthorityStates: states.filter((code) => temporary.has(code)),
  };
}

function planFields(profile: LoProfileHeaderSource): Pick<PublicLoProfile, 'showPoweredBy' | 'plan' | 'canShare'> {
  const plan = loPlanTier(profile);
  return {
    plan,
    showPoweredBy:
      plan === 'free'
        ? true
        : showPoweredBy({
            billingExempt: profile.billing_exempt === true,
            hidePoweredBy: profile.hide_powered_by === true,
          }),
    canShare: loHasFeature(plan, 'save_share'),
  };
}

/**
 * Owner draft preview. Unpublished and incomplete rows still render.
 * Missing NMLS ids stay blank so the page does not invent a license number.
 */
export function toOwnerPreviewProfile(profile: LoProfileHeaderSource, allowedApplyHosts: readonly string[] = []): PublicLoProfile {
  const fullName = filled(profile.full_name) ? profile.full_name.trim() : 'Draft page';
  const nmlsId = filled(profile.individual_nmls_id) ? profile.individual_nmls_id.trim() : '';
  const companyLegalName = filled(profile.company_legal_name) ? profile.company_legal_name.trim() : '';
  const companyNmlsId = filled(profile.company_nmls_id) ? profile.company_nmls_id.trim() : null;
  const phone = filled(profile.phone) ? profile.phone.trim() : null;
  const states = displayStates(profile, false);

  return {
    fullName,
    photoUrl: safeHttpUrl(profile.photo_url),
    title: jobTitle(profile.title),
    logoUrl: safeHttpUrl(profile.logo_url),
    initials: nameInitials(fullName),
    companyLine: companyLegalName ? companyDisplayName(companyLegalName, profile.company_dba) : '',
    companyLegalName,
    tagline: filled(profile.tagline) ? profile.tagline.trim() : null,
    nmlsId,
    nmlsUrl: nmlsId ? nmlsConsumerAccessUrl(nmlsId) : '',
    companyNmlsId,
    companyNmlsUrl: companyNmlsId ? nmlsCompanyConsumerAccessUrl(companyNmlsId) : null,
    ...stateFields(profile, states),
    ...complianceFields(profile, states, allowedApplyHosts),
    address: filled(profile.address) ? profile.address.trim() : '',
    equalHousingVariant: profile.equal_housing_variant === 'lender' ? 'lender' : 'opportunity',
    phone,
    phoneHref: phoneTelHref(phone),
    email: filled(profile.email) ? profile.email.trim() : null,
    emailHref: emailMailtoHref(profile.email),
    primaryColor: parseBrandHex(profile.primary_color) ?? BRAND_COLOR_FALLBACK,
    ...planFields(profile),
  };
}

export function toPublicLoProfile(profile: LoProfileHeaderSource, allowedApplyHosts: readonly string[] = []): PublicLoProfile | null {
  if (!isRenderableLoProfile(profile)) return null;
  const fullName = profile.full_name!.trim();
  const nmlsId = profile.individual_nmls_id!.trim();
  const companyLegalName = profile.company_legal_name!.trim();
  const phone = profile.phone!.trim();
  const companyNmlsId = filled(profile.company_nmls_id) ? profile.company_nmls_id.trim() : null;
  const tagline = filled(profile.tagline) ? profile.tagline.trim() : null;
  const address = filled(profile.address) ? profile.address.trim() : '';

  return {
    fullName,
    photoUrl: safeHttpUrl(profile.photo_url),
    title: jobTitle(profile.title),
    logoUrl: safeHttpUrl(profile.logo_url),
    initials: nameInitials(fullName),
    companyLine: companyDisplayName(companyLegalName, profile.company_dba),
    companyLegalName,
    tagline,
    nmlsId,
    nmlsUrl: nmlsConsumerAccessUrl(nmlsId),
    companyNmlsId,
    companyNmlsUrl: companyNmlsId ? nmlsCompanyConsumerAccessUrl(companyNmlsId) : null,
    ...stateFields(profile, displayStates(profile, true)),
    ...complianceFields(profile, displayStates(profile, true), allowedApplyHosts),
    address,
    equalHousingVariant: profile.equal_housing_variant === 'lender' ? 'lender' : 'opportunity',
    phone,
    phoneHref: phoneTelHref(phone),
    email: filled(profile.email) ? profile.email.trim() : null,
    emailHref: emailMailtoHref(profile.email),
    primaryColor: parseBrandHex(profile.primary_color) ?? BRAND_COLOR_FALLBACK,
    ...planFields(profile),
  };
}
