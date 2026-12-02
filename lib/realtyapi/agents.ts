/**
 * Listing agent profile from RealtyAPI's Realtor.com agent endpoints:
 * GET /agent/search?agentName=&location= finds the agent (fulfillment_id),
 * GET /agent/details?fulfillmentId= adds the bio, brokerage and license.
 *
 * RealtyAPI does not publish response samples, so the parsers accept the
 * field names Realtor.com agent payloads use (full_name / name, photo.href,
 * office.name, broker.name, description, ...) and ignore anything else.
 */
import { REALTYAPI_BASE_URL } from './photos';

export interface RealtyApiAgent {
  fulfillmentId: string | null;
  name: string | null;
  photoUrl: string | null;
  bio: string | null;
  brokerage: string | null;
  phone: string | null;
  email: string | null;
  license: string | null;
}

export const REALTYAPI_AGENT_SEARCH = `${REALTYAPI_BASE_URL}/agent/search`;
export const REALTYAPI_AGENT_DETAILS = `${REALTYAPI_BASE_URL}/agent/details`;
export const AGENT_BIO_MAX = 700;

type Rec = Record<string, unknown>;

function isRecord(value: unknown): value is Rec {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, max = 200): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, max) : null;
}

function first(record: Rec, keys: string[], max = 200): string | null {
  for (const key of keys) {
    const value = str(record[key], max);
    if (value) return value;
  }
  return null;
}

function httpsUrl(value: unknown): string | null {
  const raw = isRecord(value) ? (value.href ?? value.url) : value;
  if (typeof raw !== 'string') return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function orgName(value: unknown): string | null {
  if (typeof value === 'string') return str(value, 120);
  if (isRecord(value)) return first(value, ['name', 'fulfillment_name', 'title'], 120);
  return null;
}

function phoneOf(record: Rec): string | null {
  const direct = first(record, ['phone', 'phone_number', 'mobile'], 24);
  if (direct) return direct;
  const phones = Array.isArray(record.phones) ? record.phones : [];
  const ranked = [...phones].sort((a, b) => {
    const rank = (p: unknown) => (isRecord(p) && /mobile|cell/i.test(String(p.type ?? '')) ? 0 : 1);
    return rank(a) - rank(b);
  });
  for (const phone of ranked) {
    const number = isRecord(phone) ? str(phone.number, 24) : str(phone, 24);
    if (number) return number;
  }
  return null;
}

function licenseOf(record: Rec): string | null {
  const direct = first(record, ['license_number', 'licenseNumber', 'license', 'state_license'], 40);
  if (direct) return direct;
  const lists = [record.licenses, record.mls, record.state_licenses];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!isRecord(item)) continue;
      const number = first(item, ['license_number', 'licenseNumber', 'number', 'license_num'], 40);
      if (number) return number;
    }
  }
  return null;
}

/** Map one agent object (search row or details payload) to the fields we use. */
export function parseRealtyApiAgent(input: unknown): RealtyApiAgent | null {
  if (!isRecord(input)) return null;
  const record = isRecord(input.data) && !Array.isArray(input.data) ? { ...input, ...input.data } : input;
  const agent = isRecord(record.agent) ? { ...record, ...record.agent } : record;
  const name =
    first(agent, ['full_name', 'fullName', 'name', 'person_name', 'agent_name', 'display_name'], 80) ??
    ([str(agent.first_name, 40), str(agent.last_name, 40)].filter(Boolean).join(' ') || null);
  const broker = orgName(agent.broker) ?? orgName(agent.brokerage);
  const office = orgName(agent.office);
  return {
    fulfillmentId: first(agent, ['fulfillment_id', 'fulfillmentId', 'id', 'advertiser_id'], 40),
    name,
    photoUrl: httpsUrl(agent.photo) ?? httpsUrl(agent.avatar) ?? httpsUrl(agent.photo_url) ?? httpsUrl(agent.image),
    bio: first(agent, ['description', 'bio', 'about', 'biography'], AGENT_BIO_MAX),
    brokerage: broker ?? office,
    phone: phoneOf(agent) ?? (isRecord(agent.office) ? phoneOf(agent.office) : null),
    email: first(agent, ['email'], 120),
    license: licenseOf(agent),
  };
}

function nameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

/** Every token of the listing agent's name appears in the candidate's name. */
export function agentNameMatches(wanted: string, candidate: string | null): boolean {
  if (!candidate) return false;
  const want = nameTokens(wanted);
  const have = new Set(nameTokens(candidate));
  return want.length > 0 && want.every((token) => have.has(token));
}

/** Search results: an array, or an object holding one under a list-ish key. */
export function agentSearchRows(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (!isRecord(body)) return [];
  for (const key of ['searchResults', 'agents', 'results', 'data', 'items']) {
    const value = body[key];
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
      const nested = agentSearchRows(value);
      if (nested.length) return nested;
    }
  }
  return [];
}

export function pickAgent(body: unknown, wantedName: string): RealtyApiAgent | null {
  for (const row of agentSearchRows(body)) {
    const agent = parseRealtyApiAgent(row);
    if (agent && agentNameMatches(wantedName, agent.name)) return agent;
  }
  return null;
}

/** Details win field by field; the search row fills gaps. */
export function mergeAgents(search: RealtyApiAgent, details: RealtyApiAgent | null): RealtyApiAgent {
  if (!details) return search;
  return {
    fulfillmentId: search.fulfillmentId,
    name: search.name ?? details.name,
    photoUrl: details.photoUrl ?? search.photoUrl,
    bio: details.bio ?? search.bio,
    brokerage: details.brokerage ?? search.brokerage,
    phone: search.phone ?? details.phone,
    email: details.email ?? search.email,
    license: details.license ?? search.license,
  };
}

async function getJson(url: URL, apiKey: string, fetchImpl: typeof fetch): Promise<unknown> {
  const response = await fetchImpl(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json', 'x-realtyapi-key': apiKey },
    redirect: 'manual',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (response.status !== 200) return null;
  return (await response.json()) as unknown;
}

/** Two calls at most. Never throws; returns null when no agent matches. */
export async function fetchRealtyApiAgent(
  input: { name: string; location: string },
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<RealtyApiAgent | null> {
  try {
    const search = new URL(REALTYAPI_AGENT_SEARCH);
    search.searchParams.set('agentName', input.name);
    if (input.location) search.searchParams.set('location', input.location);
    search.searchParams.set('limit', '20');
    const found = pickAgent(await getJson(search, apiKey, fetchImpl), input.name);
    if (!found) return null;
    if (!found.fulfillmentId) return found;
    const details = new URL(REALTYAPI_AGENT_DETAILS);
    details.searchParams.set('fulfillmentId', found.fulfillmentId);
    details.searchParams.set('listings', 'false');
    let detail: RealtyApiAgent | null = null;
    try {
      detail = parseRealtyApiAgent(await getJson(details, apiKey, fetchImpl));
    } catch {
      detail = null;
    }
    return mergeAgents(found, detail);
  } catch {
    return null;
  }
}

/** ZIP from a normalized "Street, City, ST, 12345" query, else the city and state. */
export function agentSearchLocation(queryAddress: string): string {
  const zip = /(\d{5})\s*$/.exec(queryAddress);
  if (zip) return zip[1];
  const parts = queryAddress.split(',').map((part) => part.trim());
  return parts.slice(-2).join(', ');
}
