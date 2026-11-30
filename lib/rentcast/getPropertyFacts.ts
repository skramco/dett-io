import 'server-only';
import { normalizeAddress } from './address';
import {
  consumeRentCastRequest,
  readPropertyFactCache,
  writePropertyFactCache,
  type CacheReadResult,
  type ConsumeResult,
  type PropertyFactCacheRow,
} from './cache';
import { fetchRentCastProperties, readRentCastApiKey, type RentCastFetchResult } from './client';
import { isRentCastCacheFresh, rentcastMonthKey } from './constants';
import { displayablePropertyFacts, type PropertyFacts } from './facts';

export interface PropertyFactsDependencies {
  now: () => Date;
  getApiKey: () => string | undefined;
  readCache: (addressKey: string) => Promise<CacheReadResult>;
  writeCache: (row: PropertyFactCacheRow) => Promise<void>;
  tryConsumeRequest: (monthKey: string) => Promise<ConsumeResult>;
  fetchProperties: (queryAddress: string, apiKey: string) => Promise<RentCastFetchResult>;
}

export interface PropertyFactsLookup {
  facts: PropertyFacts | null;
}

let loggedMissingKey = false;

function warnMissingKey(): void {
  if (loggedMissingKey) return;
  loggedMissingKey = true;
  console.error('[rentcast] RENTCAST_API_KEY is not set. Property facts are omitted.');
}

function defaultDependencies(): PropertyFactsDependencies {
  return {
    now: () => new Date(),
    getApiKey: () => readRentCastApiKey(),
    readCache: readPropertyFactCache,
    writeCache: writePropertyFactCache,
    tryConsumeRequest: consumeRentCastRequest,
    fetchProperties: (queryAddress, apiKey) => fetchRentCastProperties(queryAddress, apiKey),
  };
}

/**
 * Look up informational property facts for one address.
 * Never throws. Missing data, a missing key, a failed request, and a spent
 * monthly budget all return `{ facts: null }` or the last cached facts.
 */
export async function getPropertyFacts(
  input: string,
  deps: PropertyFactsDependencies = defaultDependencies(),
): Promise<PropertyFactsLookup> {
  try {
    const normalized = normalizeAddress(input);
    if (!normalized) return { facts: null };

    const now = deps.now();
    const read = await deps.readCache(normalized.key);
    if (!read.ok) return { facts: null };

    const cached = read.row;
    if (cached && isRentCastCacheFresh(cached.fetchedAt, now)) {
      return { facts: displayablePropertyFacts(cached.facts) };
    }

    const apiKey = deps.getApiKey()?.trim();
    if (!apiKey) {
      warnMissingKey();
      return { facts: displayablePropertyFacts(cached?.facts ?? null) };
    }

    const slot = await deps.tryConsumeRequest(rentcastMonthKey(now));
    if (slot !== 'consumed') {
      return { facts: displayablePropertyFacts(cached?.facts ?? null) };
    }

    let outcome: RentCastFetchResult;
    try {
      outcome = await deps.fetchProperties(normalized.query, apiKey);
    } catch {
      outcome = { status: 'error', facts: null, httpStatus: null };
    }
    const previous = displayablePropertyFacts(cached?.facts ?? null);
    const storedFacts = outcome.status === 'ok' ? outcome.facts : previous;

    try {
      await deps.writeCache({
        addressKey: normalized.key,
        queryAddress: normalized.query,
        status: outcome.status,
        facts: storedFacts,
        fetchedAt: now.toISOString(),
        httpStatus: outcome.httpStatus,
      });
    } catch {
      // This view can still use the facts. A failed write leaves the row stale,
      // so a later view may spend another request.
    }

    return { facts: displayablePropertyFacts(storedFacts) };
  } catch {
    return { facts: null };
  }
}
