import 'server-only';
import { RENTCAST_PROPERTIES_ENDPOINT } from './constants';
import { propertyFactsFromUnknown, type PropertyFacts } from './facts';

export interface RentCastFetchResult {
  status: 'ok' | 'not_found' | 'error';
  facts: PropertyFacts | null;
  httpStatus: number | null;
}

export interface RentCastRequest {
  url: string;
  headers: {
    Accept: string;
    'X-Api-Key': string;
  };
}

/** Address lookup only. `limit` keeps the default 50-record page from coming back. */
export function buildPropertiesRequest(queryAddress: string, apiKey: string): RentCastRequest {
  const url = new URL(RENTCAST_PROPERTIES_ENDPOINT);
  if (url.origin !== 'https://api.rentcast.io' || url.pathname !== '/v1/properties') {
    throw new Error('RentCast property lookup URL is not /v1/properties');
  }
  url.searchParams.set('address', queryAddress);
  url.searchParams.set('limit', '1');
  return {
    url: url.toString(),
    headers: {
      Accept: 'application/json',
      'X-Api-Key': apiKey,
    },
  };
}

export function parseRentCastResponse(status: number, body: unknown, now = new Date()): RentCastFetchResult {
  if (status === 404) return { status: 'not_found', facts: null, httpStatus: status };
  if (status !== 200) return { status: 'error', facts: null, httpStatus: status };
  if (!Array.isArray(body)) return { status: 'error', facts: null, httpStatus: status };
  if (body.length === 0) return { status: 'not_found', facts: null, httpStatus: status };
  return { status: 'ok', facts: propertyFactsFromUnknown(body[0], now), httpStatus: status };
}

export function readRentCastApiKey(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env.RENTCAST_API_KEY;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * One GET /v1/properties call. Does not throw. Redirects are not followed,
 * so the API key is not sent to another host.
 */
export async function fetchRentCastProperties(
  queryAddress: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  now = new Date(),
): Promise<RentCastFetchResult> {
  const request = buildPropertiesRequest(queryAddress, apiKey);
  try {
    const response = await fetchImpl(request.url, {
      method: 'GET',
      headers: request.headers,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status >= 300 && response.status < 400) {
      return { status: 'error', facts: null, httpStatus: response.status };
    }
    const text = await response.text();
    if (!text) return parseRentCastResponse(response.status, null, now);
    try {
      return parseRentCastResponse(response.status, JSON.parse(text) as unknown, now);
    } catch {
      return { status: 'error', facts: null, httpStatus: response.status };
    }
  } catch {
    return { status: 'error', facts: null, httpStatus: null };
  }
}
