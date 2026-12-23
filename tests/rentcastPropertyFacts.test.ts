import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { normalizeAddress } from '../lib/rentcast/address';
import {
  consumeRentCastRequest,
  type CacheReadResult,
  type ConsumeResult,
  type PropertyFactCacheRow,
} from '../lib/rentcast/cache';
import {
  buildPropertiesRequest,
  fetchRentCastProperties,
  parseRentCastResponse,
  readRentCastApiKey,
} from '../lib/rentcast/client';
import {
  RENTCAST_CACHE_TTL_MS,
  RENTCAST_MONTHLY_REQUEST_CAP,
  isRentCastCacheFresh,
  rentcastMonthKey,
} from '../lib/rentcast/constants';
import { listPropertyFactItems, propertyFactsFromUnknown, PROPERTY_FACTS_DISCLAIMER, PROPERTY_FACTS_EMPTY_MESSAGE, PROPERTY_FACTS_PAGE_INTRO } from '../lib/rentcast/facts';
import { getPropertyFacts, type PropertyFactsDependencies } from '../lib/rentcast/getPropertyFacts';
import type { PropertyFacts } from '../lib/rentcast/facts';

const root = path.join(__dirname, '..');
const readRepo = (relative: string) => readFileSync(path.join(root, relative), 'utf8');

const NOW = new Date('2026-11-15T12:00:00.000Z');
const ADDRESS = '5500 Grand Lake Dr, San Antonio, TX, 78244';
const API_KEY = 'test-rentcast-key';

const fullFacts: PropertyFacts = {
  bedrooms: 3,
  bathrooms: 2,
  squareFootage: 1878,
  lotSize: 8850,
  yearBuilt: 1973,
  hoaFeeMonthly: 175,
  lastSaleDate: '2024-11-18',
  lastSalePrice: 270000,
};

function cacheRow(overrides: Partial<PropertyFactCacheRow> = {}): PropertyFactCacheRow {
  return {
    addressKey: normalizeAddress(ADDRESS)?.key ?? '',
    queryAddress: ADDRESS,
    status: 'ok',
    facts: fullFacts,
    fetchedAt: new Date(NOW.getTime() - 24 * 60 * 60 * 1000).toISOString(),
    httpStatus: 200,
    ...overrides,
  };
}

function memoryDeps(options: {
  fetchResult?: Awaited<ReturnType<PropertyFactsDependencies['fetchProperties']>>;
  fetchImpl?: PropertyFactsDependencies['fetchProperties'];
  consume?: ConsumeResult | ((month: string) => ConsumeResult);
  apiKey?: string | undefined;
  failRead?: boolean;
  failWrite?: boolean;
}): { deps: PropertyFactsDependencies; store: Map<string, PropertyFactCacheRow>; calls: { fetch: number; consume: number; write: number } } {
  const store = new Map<string, PropertyFactCacheRow>();
  const calls = { fetch: 0, consume: 0, write: 0 };
  const deps: PropertyFactsDependencies = {
    now: () => NOW,
    getApiKey: () => options.apiKey,
    readCache: async (addressKey): Promise<CacheReadResult> => {
      if (options.failRead) return { ok: false };
      return { ok: true, row: store.get(addressKey) ?? null };
    },
    writeCache: async (row) => {
      calls.write += 1;
      if (options.failWrite) throw new Error('write failed');
      store.set(row.addressKey, row);
    },
    tryConsumeRequest: async (month) => {
      calls.consume += 1;
      return typeof options.consume === 'function' ? options.consume(month) : (options.consume ?? 'consumed');
    },
    fetchProperties: async (query, apiKey) => {
      calls.fetch += 1;
      if (options.fetchImpl) return options.fetchImpl(query, apiKey);
      return (
        options.fetchResult ?? {
          status: 'ok',
          facts: fullFacts,
          httpStatus: 200,
        }
      );
    },
  };
  return { deps, store, calls };
}

describe('address normalization', () => {
  it('builds a Street, City, State, Zip query and a stable key', () => {
    const normalized = normalizeAddress(ADDRESS);
    expect(normalized).toEqual({
      key: '5500 grand lake dr||san antonio|tx|78244',
      query: '5500 Grand Lake Dr, San Antonio, TX, 78244',
      zip: '78244',
    });
  });

  it('treats spacing, case, suffixes, state names, and ZIP+4 as the same address', () => {
    const variants = [
      ADDRESS,
      '  5500  Grand   Lake   Dr. , San Antonio, TX, 78244 ',
      '5500 grand lake drive, san antonio, texas 78244-1234',
      '5500 Grand Lake Dr, San Antonio, TX 78244',
    ];
    const keys = variants.map((value) => normalizeAddress(value)?.key);
    expect(new Set(keys)).toEqual(new Set(['5500 grand lake dr||san antonio|tx|78244']));
  });

  it('matches directionals and a unit whether it is inline or its own part', () => {
    const inline = normalizeAddress('100 North Main Street Apt 4, Austin, TX 78701');
    const split = normalizeAddress('100 N Main St, Apt 4, Austin, TX, 78701');
    const hash = normalizeAddress('100 N Main St #4, Austin, TX 78701');
    expect(inline?.key).toBe('100 n main st|unit 4|austin|tx|78701');
    expect(split?.key).toBe(inline?.key);
    expect(hash?.key).toBe(inline?.key);
    expect(inline?.query).toBe('100 North Main Street Apt 4, Austin, TX, 78701');
    expect(normalizeAddress('100 N Main St Apt 5, Austin, TX 78701')?.key).not.toBe(inline?.key);
  });

  it('keeps New York the city and New York the state apart', () => {
    const named = normalizeAddress('350 5th Avenue, New York, New York, 10118');
    const coded = normalizeAddress('350 5th Ave, New York, NY 10118');
    expect(named?.key).toBe('350 5th ave||new york|ny|10118');
    expect(coded?.key).toBe(named?.key);
    expect(named?.query).toBe('350 5th Avenue, New York, NY, 10118');
  });

  it('rejects lines that are not a specific street address', () => {
    expect(normalizeAddress('')).toBeNull();
    expect(normalizeAddress('Austin, TX 78701')).toBeNull();
    expect(normalizeAddress('Main St, Austin, TX 78701')).toBeNull();
    expect(normalizeAddress('123 Main St, Austin, TX')).toBeNull();
    expect(normalizeAddress('123 Main St, Austin, ZZ 78701')).toBeNull();
    expect(normalizeAddress(`${'1'.repeat(241)} Main St, Austin, TX 78701`)).toBeNull();
  });
});

describe('RentCast response mapping', () => {
  const record = {
    id: '5500-Grand-Lake-Dr,-San-Antonio,-TX-78244',
    formattedAddress: '5500 Grand Lake Dr, San Antonio, TX 78244',
    bedrooms: 3,
    bathrooms: 2,
    squareFootage: 1878,
    lotSize: 8850,
    yearBuilt: 1973,
    lastSaleDate: '2024-11-18T00:00:00.000Z',
    lastSalePrice: 270000,
    hoa: { fee: 175 },
    owner: { names: ['Should Not Be Stored'] },
    taxAssessments: { '2024': { value: 216513 } },
    price: 999999,
    value: 999999,
  };

  it('keeps the public fact fields and drops owner, tax, and value fields', () => {
    expect(propertyFactsFromUnknown(record, NOW)).toEqual(fullFacts);
    const items = listPropertyFactItems(fullFacts);
    expect(items.map((item) => item.label)).toEqual([
      'Beds',
      'Baths',
      'Sq ft',
      'Lot sq ft',
      'Year built',
      'HOA / mo',
      'Last sale',
    ]);
    expect(items.map((item) => item.value)).toEqual([
      '3',
      '2',
      '1,878',
      '8,850',
      '1973',
      '$175',
      '$270,000 on Nov 18, 2024',
    ]);
    expect(JSON.stringify(propertyFactsFromUnknown(record, NOW))).not.toContain('Should Not Be Stored');
  });

  it('omits missing fields and does not show zero as a known value', () => {
    const sparse = propertyFactsFromUnknown(
      {
        bedrooms: 0,
        bathrooms: 0,
        squareFootage: 0,
        lotSize: null,
        yearBuilt: 0,
        hoa: { fee: 0 },
        lastSaleDate: '2020-01-15T00:00:00.000Z',
        lastSalePrice: 0,
      },
      NOW,
    );
    const items = listPropertyFactItems(sparse);
    expect(items).toEqual([
      { id: 'beds', label: 'Beds', value: 'Studio' },
      { id: 'lastSale', label: 'Last sale', value: 'Jan 15, 2020' },
    ]);
  });

  it('shows a sale price without a date, and a half bath', () => {
    const facts = propertyFactsFromUnknown(
      { bathrooms: 2.5, lastSalePrice: 199000.4, hoa: { fee: 175.5 } },
      NOW,
    );
    expect(listPropertyFactItems(facts).map((item) => `${item.label}: ${item.value}`)).toEqual([
      'Baths: 2.5',
      'HOA / mo: $175.50',
      'Last sale: $199,000',
    ]);
  });

  it('parses an empty list as not-found and a non-200 as an error', () => {
    expect(parseRentCastResponse(200, [], NOW)).toMatchObject({ status: 'not_found', facts: null });
    expect(parseRentCastResponse(404, { message: 'nope' }, NOW)).toMatchObject({ status: 'not_found' });
    expect(parseRentCastResponse(401, { message: 'bad key' }, NOW)).toMatchObject({ status: 'error', facts: null });
    expect(parseRentCastResponse(500, null, NOW)).toMatchObject({ status: 'error' });
    expect(parseRentCastResponse(200, { error: 'nope' }, NOW)).toMatchObject({ status: 'error' });
    expect(parseRentCastResponse(200, [record], NOW).facts).toEqual(fullFacts);
  });
});

describe('RentCast request', () => {
  it('calls only GET /v1/properties with the address and X-Api-Key', () => {
    const request = buildPropertiesRequest('5500 Grand Lake Dr, San Antonio, TX, 78244', API_KEY);
    const url = new URL(request.url);
    expect(`${url.origin}${url.pathname}`).toBe('https://api.rentcast.io/v1/properties');
    expect([...url.searchParams.keys()].sort()).toEqual(['address', 'limit']);
    expect(url.searchParams.get('address')).toBe('5500 Grand Lake Dr, San Antonio, TX, 78244');
    expect(url.searchParams.get('limit')).toBe('1');
    expect(url.searchParams.get('radius')).toBeNull();
    expect(url.searchParams.get('latitude')).toBeNull();
    expect(url.searchParams.get('longitude')).toBeNull();
    expect(url.searchParams.get('city')).toBeNull();
    expect(request.headers['X-Api-Key']).toBe(API_KEY);
    expect(request.headers.Accept).toBe('application/json');
    expect(request.url).not.toContain(API_KEY);

    const source = [
      readRepo('lib/rentcast/client.ts'),
      readRepo('lib/rentcast/constants.ts'),
      readRepo('lib/rentcast/getPropertyFacts.ts'),
      readRepo('lib/rentcast/cache.ts'),
    ].join('\n');
    expect(source).toContain('RENTCAST_API_KEY');
    expect(source).toContain('https://api.rentcast.io/v1/properties');
    expect(source).not.toMatch(/\/v1\/avm|rent\/long-term|\/listings|avm\/value/i);
  });

  it('reads the key from RENTCAST_API_KEY and ignores a blank value', () => {
    expect(readRentCastApiKey({ RENTCAST_API_KEY: '  abc  ' } as unknown as NodeJS.ProcessEnv)).toBe('abc');
    expect(readRentCastApiKey({ RENTCAST_API_KEY: '   ' } as unknown as NodeJS.ProcessEnv)).toBeUndefined();
    expect(readRentCastApiKey({} as unknown as NodeJS.ProcessEnv)).toBeUndefined();
  });

  it('returns an error result when the network fails and does not throw', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('socket hang up');
    }) as unknown as typeof fetch;
    const result = await fetchRentCastProperties(ADDRESS, API_KEY, fetchImpl, NOW);
    expect(result).toEqual({ status: 'error', facts: null, httpStatus: null });
  });

  it('does not follow redirects with the API key', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toContain('https://api.rentcast.io/v1/properties');
      expect(init?.redirect).toBe('manual');
      expect(new Headers(init?.headers).get('X-Api-Key')).toBe(API_KEY);
      return new Response(null, { status: 302, headers: { Location: 'https://example.test/steal' } });
    });
    const result = await fetchRentCastProperties(ADDRESS, API_KEY, fetchImpl as unknown as typeof fetch, NOW);
    expect(result.status).toBe('error');
    expect(result.httpStatus).toBe(302);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });
});

describe('property facts lookup', () => {
  it('does not call RentCast again for a fresh cached address', async () => {
    const { deps, store, calls } = memoryDeps({ apiKey: API_KEY });
    const first = await getPropertyFacts(ADDRESS, deps);
    const second = await getPropertyFacts('5500 grand lake drive, san antonio, texas 78244', deps);
    expect(first.facts).toEqual(fullFacts);
    expect(second.facts).toEqual(fullFacts);
    expect(calls.fetch).toBe(1);
    expect(calls.consume).toBe(1);
    expect(store.size).toBe(1);
    expect(JSON.stringify(second)).not.toContain(API_KEY);
  });

  it('caches not-found and error results so the next view does not call RentCast', async () => {
    const missing = memoryDeps({
      apiKey: API_KEY,
      fetchResult: { status: 'not_found', facts: null, httpStatus: 200 },
    });
    expect((await getPropertyFacts(ADDRESS, missing.deps)).facts).toBeNull();
    expect((await getPropertyFacts(ADDRESS, missing.deps)).facts).toBeNull();
    expect(missing.calls.fetch).toBe(1);
    expect(missing.store.values().next().value?.status).toBe('not_found');

    const broken = memoryDeps({
      apiKey: API_KEY,
      fetchResult: { status: 'error', facts: null, httpStatus: 500 },
    });
    expect((await getPropertyFacts(ADDRESS, broken.deps)).facts).toBeNull();
    expect((await getPropertyFacts(ADDRESS, broken.deps)).facts).toBeNull();
    expect(broken.calls.fetch).toBe(1);
    expect(broken.store.values().next().value?.status).toBe('error');
  });

  it('serves a stale row when the key is missing or the monthly cap is spent', async () => {
    const stale = cacheRow({
      fetchedAt: new Date(NOW.getTime() - RENTCAST_CACHE_TTL_MS - 1000).toISOString(),
    });
    const noKey = memoryDeps({ apiKey: undefined });
    noKey.store.set(stale.addressKey, stale);
    expect((await getPropertyFacts(ADDRESS, noKey.deps)).facts).toEqual(fullFacts);
    expect(noKey.calls.fetch).toBe(0);
    expect(noKey.calls.consume).toBe(0);

    const capped = memoryDeps({ apiKey: API_KEY, consume: 'capped' });
    capped.store.set(stale.addressKey, stale);
    expect((await getPropertyFacts(ADDRESS, capped.deps)).facts).toEqual(fullFacts);
    expect(capped.calls.fetch).toBe(0);

    const exhaustedMiss = memoryDeps({ apiKey: API_KEY, consume: 'unavailable' });
    expect((await getPropertyFacts(ADDRESS, exhaustedMiss.deps)).facts).toBeNull();
    expect(exhaustedMiss.calls.fetch).toBe(0);
  });

  it('refreshes a stale row when the budget still has room', async () => {
    const { deps, store, calls } = memoryDeps({ apiKey: API_KEY });
    const stale = cacheRow({
      fetchedAt: new Date(NOW.getTime() - RENTCAST_CACHE_TTL_MS).toISOString(),
      facts: { ...fullFacts, bedrooms: 1 },
    });
    store.set(stale.addressKey, stale);
    const result = await getPropertyFacts(ADDRESS, deps);
    expect(result.facts?.bedrooms).toBe(3);
    expect(calls.fetch).toBe(1);
    expect(store.get(stale.addressKey)?.facts?.bedrooms).toBe(3);
  });

  it('keeps previously cached facts when a refresh fails or finds nothing', async () => {
    const stale = cacheRow({
      fetchedAt: new Date(NOW.getTime() - RENTCAST_CACHE_TTL_MS - 1).toISOString(),
    });
    const failed = memoryDeps({
      apiKey: API_KEY,
      fetchResult: { status: 'error', facts: null, httpStatus: 503 },
    });
    failed.store.set(stale.addressKey, stale);
    expect((await getPropertyFacts(ADDRESS, failed.deps)).facts).toEqual(fullFacts);
    expect(failed.store.get(stale.addressKey)?.status).toBe('error');
    expect(failed.store.get(stale.addressKey)?.facts).toEqual(fullFacts);

    const gone = memoryDeps({
      apiKey: API_KEY,
      fetchResult: { status: 'not_found', facts: null, httpStatus: 200 },
    });
    gone.store.set(stale.addressKey, stale);
    expect((await getPropertyFacts(ADDRESS, gone.deps)).facts).toEqual(fullFacts);
    expect(gone.store.get(stale.addressKey)?.status).toBe('not_found');
  });

  it('stops at 50 outbound calls in a UTC month and does not throw', async () => {
    let used = 0;
    const { deps, calls } = memoryDeps({
      apiKey: API_KEY,
      consume: () => {
        if (used >= RENTCAST_MONTHLY_REQUEST_CAP) return 'capped';
        used += 1;
        return 'consumed';
      },
    });
    for (let i = 1; i <= RENTCAST_MONTHLY_REQUEST_CAP + 3; i += 1) {
      const lookup = await getPropertyFacts(`${100 + i} Main St, Austin, TX 78701`, deps);
      expect(lookup.facts).toEqual(i <= RENTCAST_MONTHLY_REQUEST_CAP ? fullFacts : null);
    }
    expect(calls.fetch).toBe(RENTCAST_MONTHLY_REQUEST_CAP);
    expect(RENTCAST_MONTHLY_REQUEST_CAP).toBe(50);
  });

  it('does not call RentCast when the address is invalid or the cache cannot be read', async () => {
    const invalid = memoryDeps({ apiKey: API_KEY });
    expect((await getPropertyFacts('not an address', invalid.deps)).facts).toBeNull();
    expect(invalid.calls.fetch).toBe(0);
    expect(invalid.calls.consume).toBe(0);

    const unread = memoryDeps({ apiKey: API_KEY, failRead: true });
    expect((await getPropertyFacts(ADDRESS, unread.deps)).facts).toBeNull();
    expect(unread.calls.fetch).toBe(0);

    const unwritten = memoryDeps({ apiKey: API_KEY, failWrite: true });
    expect((await getPropertyFacts(ADDRESS, unwritten.deps)).facts).toEqual(fullFacts);
    expect(unwritten.calls.fetch).toBe(1);
  });

  it('counts a thrown fetch as an error and does not retry it while the row is fresh', async () => {
    const { deps, calls, store } = memoryDeps({
      apiKey: API_KEY,
      fetchImpl: async () => {
        throw new Error('timeout');
      },
    });
    expect((await getPropertyFacts(ADDRESS, deps)).facts).toBeNull();
    expect((await getPropertyFacts(ADDRESS, deps)).facts).toBeNull();
    expect(calls.fetch).toBe(1);
    expect(store.values().next().value?.status).toBe('error');
  });

  it('uses the UTC calendar month and a 30-day fresh window', () => {
    expect(rentcastMonthKey(new Date('2026-11-30T23:30:00-08:00'))).toBe('2026-12');
    expect(rentcastMonthKey(NOW)).toBe('2026-11');
    expect(isRentCastCacheFresh(new Date(NOW.getTime() - RENTCAST_CACHE_TTL_MS + 1).toISOString(), NOW)).toBe(true);
    expect(isRentCastCacheFresh(new Date(NOW.getTime() - RENTCAST_CACHE_TTL_MS).toISOString(), NOW)).toBe(false);
    expect(RENTCAST_CACHE_TTL_MS).toBe(30 * 24 * 60 * 60 * 1000);
  });
});

describe('consumer copy and server-only boundary', () => {
  it('labels facts as informational RentCast data and makes no rate, approval, or value claims', () => {
    const copy = [PROPERTY_FACTS_DISCLAIMER, PROPERTY_FACTS_PAGE_INTRO, PROPERTY_FACTS_EMPTY_MESSAGE].join('\n');
    expect(PROPERTY_FACTS_DISCLAIMER).toMatch(/informational/i);
    expect(PROPERTY_FACTS_DISCLAIMER).toContain('RentCast');
    expect(PROPERTY_FACTS_DISCLAIMER).toMatch(/not verified by Dett\.io/i);
    expect(PROPERTY_FACTS_DISCLAIMER).toMatch(/not a valuation/i);
    expect(copy).not.toMatch(/guaranteed|approval|closing|pre-?approv|\brate\b|\bworth\b|AVM|appraisal value|estimated value/i);
  });

  it('keeps the API key out of client components', () => {
    const clientFiles = [
      'components/property/PropertyFactsRow.tsx',
      'components/property/PropertyFactsReview.tsx',
    ];
    for (const file of clientFiles) {
      const source = readRepo(file);
      expect(source).not.toContain('RENTCAST_API_KEY');
      expect(source).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
      expect(source).not.toContain('getPropertyFacts');
      expect(source).not.toContain('api.rentcast.io');
      expect(source).not.toMatch(/NEXT_PUBLIC_RENTCAST/);
    }
    expect(readRepo('components/property/PropertyFactsRow.tsx')).toContain('PROPERTY_FACTS_DISCLAIMER');
    expect(readRepo('app/property-facts/page.tsx')).toContain('getPropertyFacts');
    expect(readRepo('lib/rentcast/getPropertyFacts.ts')).toContain("import 'server-only'");
    const searched = [
      'lib/rentcast/client.ts',
      'lib/rentcast/cache.ts',
      'lib/rentcast/getPropertyFacts.ts',
      'lib/rentcast/facts.ts',
      'lib/rentcast/address.ts',
      'lib/rentcast/constants.ts',
      'app/property-facts/page.tsx',
      'README.md',
    ]
      .map((file) => readRepo(file))
      .join('\n');
    expect(searched).not.toContain('NEXT_PUBLIC_RENTCAST');
  });

  it('documents the env var names and the SQL cap without a secret value', () => {
    const readme = readRepo('README.md');
    const schema = readRepo('lib/supabase/schema.sql');
    expect(readme).toContain('RENTCAST_API_KEY');
    expect(readme).toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(readme).not.toMatch(/RENTCAST_API_KEY=.+\S/);
    const section = schema.slice(schema.indexOf('RentCast property facts cache'));
    expect(section).toContain('CREATE TABLE IF NOT EXISTS property_fact_cache');
    expect(section).toContain('CREATE TABLE IF NOT EXISTS rentcast_request_counts');
    expect(section).toContain('rentcast_try_consume_request');
    expect(section).toContain('request_count < 50');
    expect(section).toContain('request_count <= 50');
    expect(section).toContain('REVOKE ALL ON TABLE property_fact_cache FROM PUBLIC, anon, authenticated');
    expect(section).toContain('GRANT EXECUTE ON FUNCTION rentcast_try_consume_request(TEXT) TO service_role');
    expect(section).not.toContain('GRANT SELECT ON TABLE property_fact_cache TO anon');
  });
});

describe('consumeRentCastRequest without a service role key', () => {
  it('does not report a consumed request', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    await expect(consumeRentCastRequest('2026-11')).resolves.toBe('unavailable');
    vi.unstubAllEnvs();
  });
});
