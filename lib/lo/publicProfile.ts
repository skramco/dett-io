import { isValidHexColor } from '@/lib/embed/options';
import { isLoProfilePublishable, type LoCalculatorPick, type LoProfilePublishFields } from './profile';

const DEFAULT_BRAND_COLOR = '#196bc0';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const NMLS_INDIVIDUAL_URL = 'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/';

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama',
  AK: 'Alaska',
  AZ: 'Arizona',
  AR: 'Arkansas',
  CA: 'California',
  CO: 'Colorado',
  CT: 'Connecticut',
  DE: 'Delaware',
  DC: 'District of Columbia',
  FL: 'Florida',
  GA: 'Georgia',
  HI: 'Hawaii',
  ID: 'Idaho',
  IL: 'Illinois',
  IN: 'Indiana',
  IA: 'Iowa',
  KS: 'Kansas',
  KY: 'Kentucky',
  LA: 'Louisiana',
  ME: 'Maine',
  MD: 'Maryland',
  MA: 'Massachusetts',
  MI: 'Michigan',
  MN: 'Minnesota',
  MS: 'Mississippi',
  MO: 'Missouri',
  MT: 'Montana',
  NE: 'Nebraska',
  NV: 'Nevada',
  NH: 'New Hampshire',
  NJ: 'New Jersey',
  NM: 'New Mexico',
  NY: 'New York',
  NC: 'North Carolina',
  ND: 'North Dakota',
  OH: 'Ohio',
  OK: 'Oklahoma',
  OR: 'Oregon',
  PA: 'Pennsylvania',
  RI: 'Rhode Island',
  SC: 'South Carolina',
  SD: 'South Dakota',
  TN: 'Tennessee',
  TX: 'Texas',
  UT: 'Utah',
  VT: 'Vermont',
  VA: 'Virginia',
  WA: 'Washington',
  WV: 'West Virginia',
  WI: 'Wisconsin',
  WY: 'Wyoming',
  AS: 'American Samoa',
  GU: 'Guam',
  MP: 'Northern Mariana Islands',
  PR: 'Puerto Rico',
  VI: 'U.S. Virgin Islands',
};

export interface LoProfileRow extends LoProfilePublishFields {
  slug: string;
  photo_url: string | null;
  tagline: string | null;
  company_dba: string | null;
  email: string | null;
  preapproval_url: string | null;
  primary_color: string | null;
}

export interface PublicLoProfile {
  slug: string;
  fullName: string;
  photoUrl: string | null;
  initials: string;
  tagline: string | null;
  individualNmlsId: string;
  nmlsUrl: string;
  companyLegalName: string;
  companyDba: string | null;
  companyLabel: string;
  companyNmlsId: string;
  phone: string;
  telHref: string;
  email: string | null;
  mailtoHref: string | null;
  preapprovalUrl: string | null;
  primaryColor: string;
  licensedStates: string[];
  licensedStatesLabel: string;
  picks: LoCalculatorPick[];
}

export function nmlsIndividualUrl(id: string): string {
  return `${NMLS_INDIVIDUAL_URL}${encodeURIComponent(id.trim())}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.trim().replace(/[^\d+]/g, '')}`;
}

export function mailtoHref(email: string): string | null {
  const trimmed = email.trim();
  if (!EMAIL.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

export function httpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function nameInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : (parts[0]?.[1] ?? '');
  return `${first}${second}`.toUpperCase();
}

export function companyLabel(legalName: string, dba: string | null): string {
  if (!dba) return legalName;
  return `${legalName} (DBA ${dba})`;
}

export function licensedStateLabel(codes: readonly string[]): string {
  const names = codes.map((code) => STATE_NAMES[code] ?? code);
  if (names.length === 0) return '';
  if (names.length === 1) return `Licensed in ${names[0]}`;
  if (names.length === 2) return `Licensed in ${names[0]} and ${names[1]}`;
  return `Licensed in ${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

function trimmedOrNull(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * A row the anon client returned, narrowed to the fields the public page may render.
 * Unpublished, incomplete, and unknown rows become null so the route can 404.
 */
export function toPublicLoProfile(
  row: LoProfileRow | null,
  picks: readonly LoCalculatorPick[],
): PublicLoProfile | null {
  if (!row || !SLUG.test(row.slug)) return null;
  if (!isLoProfilePublishable(row, picks)) return null;

  const fullName = trimmedOrNull(row.full_name);
  const individualNmlsId = trimmedOrNull(row.individual_nmls_id);
  const companyLegalName = trimmedOrNull(row.company_legal_name);
  const companyNmlsId = trimmedOrNull(row.company_nmls_id);
  const phone = trimmedOrNull(row.phone);
  if (!fullName || !individualNmlsId || !companyLegalName || !companyNmlsId || !phone) return null;

  const companyDba = trimmedOrNull(row.company_dba);
  const email = trimmedOrNull(row.email);
  const licensedStates = [...(row.licensed_states ?? [])];
  const primaryColor =
    row.primary_color && isValidHexColor(row.primary_color) ? row.primary_color : DEFAULT_BRAND_COLOR;

  return {
    slug: row.slug,
    fullName,
    photoUrl: httpUrl(row.photo_url),
    initials: nameInitials(fullName),
    tagline: trimmedOrNull(row.tagline),
    individualNmlsId,
    nmlsUrl: nmlsIndividualUrl(individualNmlsId),
    companyLegalName,
    companyDba,
    companyLabel: companyLabel(companyLegalName, companyDba),
    companyNmlsId,
    phone,
    telHref: telHref(phone),
    email,
    mailtoHref: email ? mailtoHref(email) : null,
    preapprovalUrl: httpUrl(row.preapproval_url),
    primaryColor,
    licensedStates,
    licensedStatesLabel: licensedStateLabel(licensedStates),
    picks: [...picks].sort((a, b) => a.sort_order - b.sort_order),
  };
}
