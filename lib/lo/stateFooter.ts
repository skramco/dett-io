import { companyDisplayName } from '@/lib/lo/display';
import {
  NMLS_CONSUMER_ACCESS_HOST,
  stateDisclosureRule,
  texasSmlNotice,
  type StateDisclosureRule,
  type StateLicenseTypeOption,
} from '@/lib/lo/stateDisclosureRules';
import { US_LICENSE_STATES } from '@/lib/lo/states';

/**
 * Builds the per-state footer lines from lib/lo/stateDisclosureRules.ts.
 * Not legal advice: the rules table needs compliance review before it is relied on.
 *
 * A line is only produced when every field the state needs is present, so a
 * missing field leaves the state without a line and the page cannot publish
 * (the publish check and lo_profile_fields_ready() both require a line per state).
 */

/** Same ceiling as DISCLOSURE_LIMIT in lib/lo/auth/slugClaim.ts. */
export const STATE_LINE_MAX = 500;

export const STATE_LICENSE_VALUE_MAX = 40;
export const STATE_WEBSITE_MAX = 200;

// A type alias (not an interface) so it stays assignable to the Supabase Json type.
export type StateLicenseInfo = {
  license_type?: string;
  license_number?: string;
  individual_license_number?: string;
  company_website?: string;
};

export type StateLicenseInfoMap = Record<string, StateLicenseInfo>;

export interface StateFooterInput {
  full_name: string | null | undefined;
  company_legal_name: string | null | undefined;
  company_dba?: string | null;
  company_nmls_id: string | null | undefined;
  individual_nmls_id: string | null | undefined;
  address?: string | null;
  phone?: string | null;
  temporary_authority_states?: readonly string[] | null;
  state_license_info?: StateLicenseInfoMap | null;
}

export type StateFieldKind =
  | 'license_type'
  | 'license_number'
  | 'individual_license_number'
  | 'company_website'
  | 'address'
  | 'phone'
  | 'base';

export interface StateFieldRequirement {
  kind: StateFieldKind;
  label: string;
  help?: string;
  required: boolean;
  options?: readonly { id: string; label: string }[];
}

const NMLS_ID = /^\d{1,12}$/;
const LICENSE_VALUE = /^[A-Za-z0-9][A-Za-z0-9 .\-/]*$/;

function text(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

function nmls(value: string | null | undefined): string {
  const trimmed = text(value);
  return NMLS_ID.test(trimmed) ? trimmed : '';
}

function sentence(value: string): string {
  const trimmed = value.trim().replace(/[.\s]+$/, '');
  return trimmed ? `${trimmed}.` : '';
}

export function stateName(code: string): string {
  return US_LICENSE_STATES.find((state) => state.code === code)?.name ?? code;
}

export function selectedLicenseType(rule: StateDisclosureRule, info: StateLicenseInfo | undefined): StateLicenseTypeOption | null {
  if (!rule.licenseTypes) return null;
  return rule.licenseTypes.find((option) => option.id === info?.license_type) ?? null;
}

/**
 * State-specific inputs the editor shows for one state, in display order.
 * Base fields (names and NMLS IDs) are checked separately by missingStateFields.
 */
export function stateFieldRequirements(code: string, info: StateLicenseInfo | undefined): StateFieldRequirement[] {
  const rule = stateDisclosureRule(code);
  const fields: StateFieldRequirement[] = [];
  const name = stateName(code);
  if (rule.licenseTypes) {
    fields.push({
      kind: 'license_type',
      label: `${name} license type`,
      required: true,
      options: rule.licenseTypes.map((option) => ({ id: option.id, label: option.label })),
    });
    const type = selectedLicenseType(rule, info);
    if (type?.needsNumber) {
      fields.push({ kind: 'license_number', label: `${name} company license number`, required: true });
    }
    if (type?.needsIndividualNumber) {
      fields.push({ kind: 'individual_license_number', label: `Your ${name} license number`, required: true });
    }
  } else if (rule.licenseNumber) {
    fields.push({
      kind: 'license_number',
      label: rule.licenseNumber.label,
      help: rule.licenseNumber.help,
      required: rule.licenseNumberOptional !== true,
    });
  }
  if (rule.companyWebsite) {
    fields.push({
      kind: 'company_website',
      label: 'Company website',
      help: `${name} requires the company website on ads if the company has one. Leave blank if it has none.`,
      required: false,
    });
  }
  return fields;
}

/** Labels of everything still missing before this state's line can be generated. */
export function missingStateFields(input: StateFooterInput, code: string): string[] {
  const rule = stateDisclosureRule(code);
  const info = input.state_license_info?.[code];
  const missing: string[] = [];
  if (!text(input.full_name)) missing.push('Name');
  if (!text(input.company_legal_name)) missing.push('Company legal name');
  if (!nmls(input.company_nmls_id)) missing.push('Company NMLS ID');
  if (!nmls(input.individual_nmls_id)) missing.push('Individual NMLS ID');
  for (const field of stateFieldRequirements(code, info)) {
    if (!field.required) continue;
    const value =
      field.kind === 'license_type'
        ? selectedLicenseType(rule, info)?.id
        : field.kind === 'license_number'
          ? text(info?.license_number)
          : field.kind === 'individual_license_number'
            ? text(info?.individual_license_number)
            : '';
    if (!value) missing.push(field.label);
  }
  // The company contact line is on every page and flyer, so every state needs both.
  if (!text(input.address)) missing.push('Office address');
  if (!text(input.phone)) missing.push('Phone');
  return missing;
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

/** Company license phrase for a state with no license types, or '' when it has none to show. */
function rulePhrase(rule: StateDisclosureRule, values: Record<string, string>): string {
  if (!rule.licensePhrase) return '';
  if (rule.licensePhrase.includes('{number}') && !values.number) return '';
  return fill(rule.licensePhrase, values);
}

/**
 * Company contact line shown on every page and flyer (Dec 2026 review, A12):
 * "{company legal name}{, d/b/a DBA}, {office address}, {phone}."
 * Empty until the company name, address and phone are all filled in.
 */
export function companyContactLine(input: Pick<StateFooterInput, 'company_legal_name' | 'company_dba' | 'address' | 'phone'>): string {
  const legal = text(input.company_legal_name);
  const address = text(input.address).replace(/[.\s]+$/, '');
  const phone = text(input.phone);
  if (!legal || !address || !phone) return '';
  const dba = text(input.company_dba);
  return `${legal}${dba ? `, d/b/a ${dba}` : ''}, ${address}, ${phone}.`;
}

/** The state has its own licensure sentence, so it is never named in the generic "is licensed in" sentence. */
export function hasOwnLicensureSentence(code: string): boolean {
  return stateDisclosureRule(code).ownLicensureSentence === true;
}

/**
 * The footer line for one state, or null while a required field is missing.
 * A temporary-authority state is never called licensed.
 */
export function stateDisclosureText(input: StateFooterInput, code: string): string | null {
  if (missingStateFields(input, code).length > 0) return null;
  const rule = stateDisclosureRule(code);
  const info = input.state_license_info?.[code] ?? {};
  const fullName = text(input.full_name);
  const company = companyDisplayName(text(input.company_legal_name), input.company_dba);
  const companyNmls = nmls(input.company_nmls_id);
  const individualNmls = nmls(input.individual_nmls_id);
  const state = stateName(code);
  const temporary = (input.temporary_authority_states ?? []).includes(code);
  const values = {
    name: fullName,
    company,
    state,
    number: text(info.license_number).replace(/^#/, ''),
    individualNumber: text(info.individual_license_number).replace(/^#/, ''),
  };
  const nmlsLabel = (id: string) => (rule.nmlsWithConsumerAccess ? `NMLS ID # ${id} (${NMLS_CONSUMER_ACCESS_HOST})` : `NMLS ID #${id}`);

  const parts: string[] = [`${company} (${nmlsLabel(companyNmls)}).`];
  const type = selectedLicenseType(rule, info);
  // The DRE phrase names the loan officer, so it follows the loan officer part.
  const typeNamesPerson = Boolean(type?.phrase.includes('{name}'));
  if (type && !typeNamesPerson && type.phrase) parts.push(fill(type.phrase, values));
  if (!type) parts.push(rulePhrase(rule, values));

  if (temporary) {
    parts.push(`${fullName} (${nmlsLabel(individualNmls)}).`);
    parts.push(
      rule.temporaryAuthorityPhrase
        ? fill(rule.temporaryAuthorityPhrase, values)
        : `${fullName} is operating under temporary authority in ${state}.`,
    );
  } else if (rule.ownLicensureSentence) {
    // A state-prescribed licensure statement replaces the generic "licensed in" wording.
    parts.push(`${fullName} (${nmlsLabel(individualNmls)}).`);
  } else {
    parts.push(`${fullName} (${nmlsLabel(individualNmls)}), licensed in ${state}.`);
  }
  if (type && typeNamesPerson) parts.push(fill(type.phrase, values));
  if (type?.extra) parts.push(fill(type.extra, values));
  if (rule.officeAddress) parts.push(sentence(`Office: ${text(input.address)}`));
  if (rule.businessPhone) parts.push(sentence(`Phone: ${text(input.phone)}`));
  if (rule.companyWebsite && text(info.company_website)) parts.push(sentence(`Website: ${text(info.company_website)}`));

  const line = parts.filter(Boolean).join(' ');
  return line.length > STATE_LINE_MAX ? null : line;
}

/** One generated line per state that has everything it needs. */
export function generateStateDisclosures(input: StateFooterInput, states: readonly string[]): Record<string, string> {
  const lines: Record<string, string> = {};
  for (const code of states) {
    const line = stateDisclosureText(input, code);
    if (line) lines[code] = line;
  }
  return lines;
}

/** Selected states that still need a field, with what is missing. */
export function statesMissingFields(
  input: StateFooterInput,
  states: readonly string[],
): { code: string; missing: string[] }[] {
  return states
    .map((code) => ({ code, missing: missingStateFields(input, code) }))
    .filter((item) => item.missing.length > 0);
}

function cleanValue(value: unknown, max: number, pattern: RegExp | null): { ok: true; value: string } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, value: '' };
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim().replace(/^#\s*/, '');
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > max) return { ok: false };
  if (pattern && !pattern.test(trimmed)) return { ok: false };
  return { ok: true, value: trimmed };
}

/** Validates the state_license_info draft field. Unknown keys and states outside `states` are dropped. */
export function parseStateLicenseInfo(
  value: unknown,
  states: readonly string[] | undefined,
): { ok: true; value: StateLicenseInfoMap } | { ok: false } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false };
  const allowed = states ? new Set(states) : null;
  const result: StateLicenseInfoMap = {};
  for (const [rawCode, rawInfo] of Object.entries(value)) {
    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) continue;
    if (allowed && !allowed.has(code)) continue;
    if (!rawInfo || typeof rawInfo !== 'object' || Array.isArray(rawInfo)) return { ok: false };
    const record = rawInfo as Record<string, unknown>;
    const info: StateLicenseInfo = {};
    const rule = stateDisclosureRule(code);
    if (typeof record.license_type === 'string' && rule.licenseTypes?.some((option) => option.id === record.license_type)) {
      info.license_type = record.license_type;
    }
    const number = cleanValue(record.license_number, STATE_LICENSE_VALUE_MAX, LICENSE_VALUE);
    const individual = cleanValue(record.individual_license_number, STATE_LICENSE_VALUE_MAX, LICENSE_VALUE);
    const website = cleanValue(record.company_website, STATE_WEBSITE_MAX, /^[^\s<>"]+$/);
    if (!number.ok || !individual.ok || !website.ok) return { ok: false };
    if (number.value) info.license_number = number.value;
    if (individual.value) info.individual_license_number = individual.value;
    if (website.value) info.company_website = website.value;
    if (Object.keys(info).length > 0) result[code] = info;
  }
  return { ok: true, value: result };
}

/** Reads a stored JSONB value. Anything malformed is treated as empty. */
export function stateLicenseInfoRecord(value: unknown): StateLicenseInfoMap {
  const parsed = parseStateLicenseInfo(value, undefined);
  return parsed.ok ? parsed.value : {};
}

export interface CompactStateFooter {
  /** Company and loan officer with NMLS IDs, written once. */
  identity: string;
  /** Company contact line (always), then website sentences a selected state requires, written once. */
  contact: string[];
  /** Loan officer name, for the "is licensed in" sentence. */
  name: string;
  /** Names of licensed states that use the generic wording. Never a state with its own licensure sentence. */
  licensedIn: string[];
  /** Names of temporary-authority states that use the generic wording. Never called licensed. */
  temporaryIn: string[];
  /** State-prescribed sentences, one entry per state that has any. */
  stateNotes: { code: string; text: string }[];
}

function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** "{LO name} is licensed in A and B." (Dec 2026 review, A6). */
export function licensedInSentence(name: string, names: readonly string[]): string {
  return names.length ? `${name} is licensed in ${joinNames(names)}.` : '';
}

export function temporaryInSentence(names: readonly string[]): string {
  return names.length ? `Operating under temporary authority in ${joinNames(names)}.` : '';
}

/**
 * The same content as the per-state lines, without repeating the company and
 * NMLS IDs for every state. Returns null unless every selected state has all
 * of its fields, so a page never shows a partial footer.
 */
export function compactStateFooter(input: StateFooterInput, states: readonly string[]): CompactStateFooter | null {
  const codes = [...new Set(states.filter((code) => /^[A-Z]{2}$/.test(code)))];
  if (codes.length === 0) return null;
  if (codes.some((code) => stateDisclosureText(input, code) === null)) return null;
  const rules = codes.map((code) => ({ code, rule: stateDisclosureRule(code) }));
  const virginia = rules.some(({ rule }) => rule.nmlsWithConsumerAccess);
  const nmlsLabel = (id: string) => (virginia ? `NMLS ID # ${id} (${NMLS_CONSUMER_ACCESS_HOST})` : `NMLS ID #${id}`);
  const fullName = text(input.full_name);
  const company = companyDisplayName(text(input.company_legal_name), input.company_dba);
  const identity = `${company} (${nmlsLabel(nmls(input.company_nmls_id))}). ${fullName} (${nmlsLabel(nmls(input.individual_nmls_id))}).`;

  const contact: string[] = [companyContactLine(input)];
  const websites = [
    ...new Set(
      rules
        .filter(({ rule }) => rule.companyWebsite)
        .map(({ code }) => text(input.state_license_info?.[code]?.company_website))
        .filter(Boolean),
    ),
  ];
  for (const site of websites) contact.push(sentence(`Website: ${site}`));

  const temporarySet = new Set(input.temporary_authority_states ?? []);
  const licensedIn: string[] = [];
  const temporaryIn: string[] = [];
  const stateNotes: { code: string; text: string }[] = [];
  for (const { code, rule } of rules) {
    const info = input.state_license_info?.[code] ?? {};
    const values = {
      name: fullName,
      company,
      state: stateName(code),
      number: text(info.license_number).replace(/^#/, ''),
      individualNumber: text(info.individual_license_number).replace(/^#/, ''),
    };
    const notes: string[] = [];
    const type = selectedLicenseType(rule, info);
    if (type) notes.push(fill(type.phrase, values));
    else notes.push(rulePhrase(rule, values));
    if (type?.extra) notes.push(fill(type.extra, values));
    if (temporarySet.has(code)) {
      if (rule.temporaryAuthorityPhrase) notes.push(fill(rule.temporaryAuthorityPhrase, values));
      else temporaryIn.push(stateName(code));
    } else if (!rule.ownLicensureSentence) {
      licensedIn.push(stateName(code));
    }
    const noteText = notes.filter(Boolean).join(' ');
    if (noteText) stateNotes.push({ code, text: noteText });
  }
  return { identity, contact, name: fullName, licensedIn, temporaryIn, stateNotes };
}

/** Texas SML notice for the selected license type, or null when Texas is not selected or has no type yet. */
export function texasNoticeFor(input: Pick<StateFooterInput, 'state_license_info'>, states: readonly string[]): string | null {
  if (!states.includes('TX')) return null;
  return texasSmlNotice(input.state_license_info?.TX?.license_type);
}
