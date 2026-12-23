export interface NormalizedAddress {
  /** Stable identity for the per-address cache. */
  key: string;
  /** `Street, City, State, Zip` sent to RentCast. */
  query: string;
  /** Five-digit ZIP. */
  zip: string;
}

const MAX_ADDRESS_LENGTH = 240;

const STATE_NAME_TO_CODE: Record<string, string> = {
  alabama: 'AL',
  alaska: 'AK',
  arizona: 'AZ',
  arkansas: 'AR',
  california: 'CA',
  colorado: 'CO',
  connecticut: 'CT',
  delaware: 'DE',
  'district of columbia': 'DC',
  florida: 'FL',
  georgia: 'GA',
  hawaii: 'HI',
  idaho: 'ID',
  illinois: 'IL',
  indiana: 'IN',
  iowa: 'IA',
  kansas: 'KS',
  kentucky: 'KY',
  louisiana: 'LA',
  maine: 'ME',
  maryland: 'MD',
  massachusetts: 'MA',
  michigan: 'MI',
  minnesota: 'MN',
  mississippi: 'MS',
  missouri: 'MO',
  montana: 'MT',
  nebraska: 'NE',
  nevada: 'NV',
  'new hampshire': 'NH',
  'new jersey': 'NJ',
  'new mexico': 'NM',
  'new york': 'NY',
  'north carolina': 'NC',
  'north dakota': 'ND',
  ohio: 'OH',
  oklahoma: 'OK',
  oregon: 'OR',
  pennsylvania: 'PA',
  'rhode island': 'RI',
  'south carolina': 'SC',
  'south dakota': 'SD',
  tennessee: 'TN',
  texas: 'TX',
  utah: 'UT',
  vermont: 'VT',
  virginia: 'VA',
  washington: 'WA',
  'west virginia': 'WV',
  wisconsin: 'WI',
  wyoming: 'WY',
};

const STATE_CODES = new Set(Object.values(STATE_NAME_TO_CODE));

const TOKEN_MAP: Record<string, string> = {
  street: 'st',
  avenue: 'ave',
  boulevard: 'blvd',
  drive: 'dr',
  road: 'rd',
  lane: 'ln',
  court: 'ct',
  place: 'pl',
  terrace: 'ter',
  circle: 'cir',
  highway: 'hwy',
  parkway: 'pkwy',
  trail: 'trl',
  north: 'n',
  south: 's',
  east: 'e',
  west: 'w',
  northeast: 'ne',
  northwest: 'nw',
  southeast: 'se',
  southwest: 'sw',
};

export function toStateCode(value: string): string | null {
  const normalized = value.trim().replace(/\./g, '').replace(/\s+/g, ' ').toLowerCase();
  if (/^[a-z]{2}$/.test(normalized)) {
    const code = normalized.toUpperCase();
    return STATE_CODES.has(code) ? code : null;
  }
  return STATE_NAME_TO_CODE[normalized] ?? null;
}

function collapse(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeTokens(value: string): string {
  return value
    .toLowerCase()
    .replace(/#/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => TOKEN_MAP[token] ?? token)
    .join(' ');
}

function unitIdFromPart(part: string): string | null {
  const match = part.trim().match(/^(?:#\s*|(?:apartment|apt|unit|suite|ste)\s+#?\s*)([a-z0-9-]+)$/i);
  return match ? match[1] : null;
}

function peelUnit(street: string): { street: string; unit: string } {
  const hash = street.match(/^(.*\d.*?)(?:\s*#\s*)([a-z0-9-]+)$/i);
  if (hash?.[1]?.trim()) return { street: hash[1].trim(), unit: hash[2] };
  const word = street.match(/^(.*\d.*?)(?:\s+(?:apartment|apt|unit|suite|ste))\s+#?\s*([a-z0-9-]+)$/i);
  if (word?.[1]?.trim()) return { street: word[1].trim(), unit: word[2] };
  return { street: street.trim(), unit: '' };
}

const STREET_SUFFIXES = new Set([
  'st', 'street', 'ave', 'av', 'avenue', 'blvd', 'boulevard', 'dr', 'drive', 'rd', 'road', 'ln', 'lane',
  'ct', 'court', 'pl', 'place', 'ter', 'terrace', 'cir', 'circle', 'hwy', 'highway', 'pkwy', 'parkway',
  'trl', 'trail', 'way', 'loop', 'sq', 'square', 'aly', 'alley', 'cv', 'cove', 'xing', 'crossing',
]);
const DIRECTIONS = new Set(['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw', 'north', 'south', 'east', 'west']);

/**
 * Split "1234 Main St Irvine" into street and city when the officer left out
 * the comma, at the last street-type word (St, Ave, Dr and so on), keeping a
 * trailing direction or unit with the street. Null when there is no such word.
 */
function splitStreetCity(value: string): [string, string] | null {
  const tokens = collapse(value).split(' ');
  for (let index = tokens.length - 2; index >= 2; index -= 1) {
    if (!STREET_SUFFIXES.has(tokens[index].toLowerCase())) continue;
    let end = index + 1;
    if (end < tokens.length - 1 && DIRECTIONS.has(tokens[end].toLowerCase())) end += 1;
    const unit = tokens.slice(end).join(' ').match(/^((?:#\s*|(?:apartment|apt|unit|suite|ste)\s+#?\s*)[a-z0-9-]+)\s+\S/i);
    if (unit) end += unit[1].split(' ').length;
    const street = tokens.slice(0, end).join(' ');
    const city = tokens.slice(end).join(' ');
    if (!/\d/.test(tokens[0]) || city.length < 2) return null;
    return [street, city];
  }
  return null;
}

function splitState(parts: string[]): { parts: string[]; state: string } | null {
  const last = parts[parts.length - 1];
  const exact = toStateCode(last);
  if (exact && !/\d/.test(last)) {
    const rest = parts.slice(0, -1);
    if (rest.length >= 2) return { parts: rest, state: exact };
    const pair = rest.length === 1 ? splitStreetCity(rest[0]) : null;
    if (pair) return { parts: pair, state: exact };
  }

  const tokens = last.split(/\s+/);
  for (let size = 1; size <= Math.min(3, tokens.length - 1); size += 1) {
    const code = toStateCode(tokens.slice(-size).join(' '));
    if (!code) continue;
    const city = tokens.slice(0, -size).join(' ').trim();
    if (city.length < 2) continue;
    if (parts.length === 1) {
      const pair = splitStreetCity(city);
      if (!pair) continue;
      return { parts: pair, state: code };
    }
    return { parts: [...parts.slice(0, -1), city], state: code };
  }
  return null;
}

/**
 * Normalize a single-line US address into a cache key and the RentCast query
 * form `Street, City, State, Zip`. Returns null when the line is not a
 * specific street address (no street number, city, state, and ZIP).
 */
export function normalizeAddress(input: string): NormalizedAddress | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.normalize('NFKC').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length < 8 || cleaned.length > MAX_ADDRESS_LENGTH) return null;

  const zipMatch = cleaned.match(/^(.*?)(?:,|\s)+(\d{5})(?:-\d{4})?$/);
  if (!zipMatch) return null;
  const zip = zipMatch[2];
  const beforeZip = zipMatch[1].replace(/[,\s]+$/, '').trim();
  if (!beforeZip) return null;

  const parts = beforeZip.split(',').map((part) => part.trim()).filter(Boolean);
  const split = splitState(parts);
  if (!split || split.parts.length < 2) return null;

  const city = collapse(split.parts[split.parts.length - 1] ?? '');
  if (city.length < 2) return null;

  let unit = '';
  const streetParts: string[] = [];
  split.parts.slice(0, -1).forEach((part, index) => {
    const unitId = index === 0 ? null : unitIdFromPart(part);
    if (unitId) {
      unit = unitId;
      return;
    }
    streetParts.push(part);
  });

  const peeled = peelUnit(streetParts.join(' '));
  if (peeled.unit) unit = peeled.unit;
  const street = collapse(peeled.street);
  if (!street || !/\d/.test(street)) return null;

  const streetQuery = collapse(unit ? `${street} Apt ${unit}` : street);
  const query = `${streetQuery}, ${city}, ${split.state}, ${zip}`;
  const key = [
    normalizeTokens(street),
    unit ? `unit ${normalizeTokens(unit)}` : '',
    normalizeTokens(city),
    split.state.toLowerCase(),
    zip,
  ].join('|');

  return { key, query, zip };
}

const ADDRESS_EXAMPLE = '1234 Main St, Irvine, CA 92620';

/**
 * Why `normalizeAddress` refused a line, in words an officer can act on.
 * Null when the line normalizes.
 */
export function addressProblem(input: string): string | null {
  if (normalizeAddress(input)) return null;
  const cleaned = typeof input === 'string' ? input.normalize('NFKC').replace(/\./g, ' ').replace(/\s+/g, ' ').trim() : '';
  if (!cleaned) return 'Enter the property address, like ' + ADDRESS_EXAMPLE + '.';
  if (cleaned.length > MAX_ADDRESS_LENGTH) return 'That address is too long. Enter just the street, city, state and ZIP.';
  const zipMatch = cleaned.match(/^(.*?)(?:,|\s)+(\d{5})(?:-\d{4})?$/);
  if (!zipMatch) return 'Add the 5-digit ZIP code at the end, like ' + ADDRESS_EXAMPLE + '.';
  const parts = zipMatch[1].replace(/[,\s]+$/, '').split(',').map((part) => part.trim()).filter(Boolean);
  const last = parts[parts.length - 1] ?? '';
  const tokens = last.split(/\s+/);
  const hasState = [1, 2, 3].some((size) => size <= tokens.length && toStateCode(tokens.slice(-size).join(' ')) !== null);
  if (!hasState) return 'Add the state before the ZIP, like ' + ADDRESS_EXAMPLE + '.';
  if (!/\d/.test(parts[0] ?? '')) {
    return 'Start with the house number and street, like ' + ADDRESS_EXAMPLE + '.';
  }
  return 'Put a comma between the street and the city, like ' + ADDRESS_EXAMPLE + '.';
}
