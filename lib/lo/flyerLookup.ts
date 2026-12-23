import 'server-only';
import { flyerDraftFromSources, flyerToJson, sanitizeFlyer, type FlyerData, type FlyerSourceAgent } from '@/lib/lo/flyer';
import { agentSearchLocation, fetchRealtyApiAgent } from '@/lib/realtyapi/agents';
import { fetchRealtyApiPhotos, readRealtyApiKey } from '@/lib/realtyapi/photos';
import { addressProblem, normalizeAddress } from '@/lib/rentcast/address';
import { buildPropertiesRequest, readRentCastApiKey } from '@/lib/rentcast/client';
import {
  buildMarketUrl,
  buildSaleListingUrl,
  parseRentCastMarket,
  parseRentCastRecord,
  parseRentCastSaleListing,
  type RentCastListingDraft,
  type RentCastMarketDraft,
  type RentCastRecordDraft,
} from '@/lib/rentcast/listing';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import type { Json } from '@/lib/supabase/types';

/** A looked-up address is reused for this long by any officer. */
export const FLYER_LOOKUP_CACHE_DAYS = 30;
/** Outbound lookups one officer can start per rolling 24 hours. Cache hits are free. */
export const FLYER_LOOKUPS_PER_DAY = 25;

const DAY_MS = 24 * 60 * 60 * 1000;

export type FlyerLookupResult =
  | { ok: true; draft: FlyerData; cached: boolean }
  | { ok: false; error: string; status: number };

export const FLYER_ADDRESS_ERROR = 'Enter a full street address with city, state and ZIP.';
export const FLYER_LIMIT_ERROR = `You've looked up ${FLYER_LOOKUPS_PER_DAY} new addresses today. Try again tomorrow, or enter the details by hand.`;

export interface FlyerLookupDeps {
  now: () => Date;
  readCached: (addressKey: string, since: Date) => Promise<FlyerData | null>;
  countRecent: (profileId: string, since: Date) => Promise<number>;
  save: (row: { profileId: string; addressKey: string; draft: FlyerData }) => Promise<void>;
  fetchRecord: (query: string) => Promise<RentCastRecordDraft | null>;
  fetchListing: (query: string) => Promise<RentCastListingDraft | null>;
  fetchPhotos: (query: string) => Promise<string[]>;
  /** RentCast ZIP statistics. Optional so older test doubles still work. */
  fetchMarket?: (zipCode: string) => Promise<RentCastMarketDraft | null>;
  /** Listing agent's public profile by name near the property. */
  fetchAgent: (name: string, location: string) => Promise<FlyerSourceAgent | null>;
}

export async function lookupFlyerDraft(
  input: { profileId: string; address: string },
  deps: FlyerLookupDeps = defaultFlyerLookupDeps(),
): Promise<FlyerLookupResult> {
  const normalized = normalizeAddress(input.address);
  if (!normalized) return { ok: false, error: addressProblem(input.address) ?? FLYER_ADDRESS_ERROR, status: 400 };
  const now = deps.now();

  const cached = await deps.readCached(normalized.key, new Date(now.getTime() - FLYER_LOOKUP_CACHE_DAYS * DAY_MS));
  // Drafts saved before home details and ZIP stats were looked up are fetched again.
  if (cached && (cached.details !== null || cached.market !== null)) return { ok: true, draft: cached, cached: true };

  const recent = await deps.countRecent(input.profileId, new Date(now.getTime() - DAY_MS));
  if (recent >= FLYER_LOOKUPS_PER_DAY) return { ok: false, error: FLYER_LIMIT_ERROR, status: 429 };

  const [record, listing, photos, market] = await Promise.all([
    deps.fetchRecord(normalized.query).catch(() => null),
    deps.fetchListing(normalized.query).catch(() => null),
    deps.fetchPhotos(normalized.query).catch(() => [] as string[]),
    deps.fetchMarket ? deps.fetchMarket(normalized.zip).catch(() => null) : Promise.resolve(null),
  ]);
  const agent = listing?.agentName
    ? await deps.fetchAgent(listing.agentName, agentSearchLocation(normalized.query)).catch(() => null)
    : null;
  const draft = flyerDraftFromSources({ address: normalized.query, record, listing, photos, agent, market });
  if (!draft) return { ok: false, error: FLYER_ADDRESS_ERROR, status: 400 };

  const found = record !== null || listing !== null || photos.length > 0;
  if (!found) return { ok: true, draft, cached: false };
  try {
    await deps.save({ profileId: input.profileId, addressKey: normalized.key, draft });
  } catch {
    // The officer still gets the draft. The next lookup of this address spends another request.
  }
  return { ok: true, draft, cached: false };
}

async function getJson(url: string, headers: Record<string, string>): Promise<unknown> {
  const response = await fetch(url, {
    method: 'GET',
    headers,
    redirect: 'manual',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (response.status !== 200) return null;
  return (await response.json()) as unknown;
}

function defaultFlyerLookupDeps(): FlyerLookupDeps {
  const service = createServiceRoleClient();
  const rentcastKey = readRentCastApiKey();
  const realtyKey = readRealtyApiKey();
  if (!rentcastKey) console.error('[flyer] RENTCAST_API_KEY is not set. Flyer lookups return empty drafts.');
  if (!realtyKey) console.error('[flyer] REALTYAPI_KEY is not set. Flyer lookups return no photos.');

  return {
    now: () => new Date(),
    readCached: async (addressKey, since) => {
      if (!service) return null;
      const { data } = await service
        .from('lo_flyer_lookups')
        .select('draft')
        .eq('address_key', addressKey)
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data ? sanitizeFlyer(data.draft) : null;
    },
    countRecent: async (profileId, since) => {
      if (!service) return 0;
      const { count } = await service
        .from('lo_flyer_lookups')
        .select('id', { count: 'exact', head: true })
        .eq('profile_id', profileId)
        .gte('created_at', since.toISOString());
      return count ?? 0;
    },
    save: async ({ profileId, addressKey, draft }) => {
      if (!service) return;
      const { error } = await service
        .from('lo_flyer_lookups')
        .insert({ profile_id: profileId, address_key: addressKey, draft: flyerToJson(draft) as Json });
      if (error) throw new Error('flyer lookup save failed');
    },
    fetchRecord: async (query) => {
      if (!rentcastKey) return null;
      const request = buildPropertiesRequest(query, rentcastKey);
      return parseRentCastRecord(await getJson(request.url, request.headers));
    },
    fetchListing: async (query) => {
      if (!rentcastKey) return null;
      return parseRentCastSaleListing(
        await getJson(buildSaleListingUrl(query), { Accept: 'application/json', 'X-Api-Key': rentcastKey }),
      );
    },
    fetchMarket: async (zipCode) => {
      if (!rentcastKey) return null;
      return parseRentCastMarket(await getJson(buildMarketUrl(zipCode), { Accept: 'application/json', 'X-Api-Key': rentcastKey }));
    },
    fetchPhotos: async (query) => (realtyKey ? fetchRealtyApiPhotos(query, realtyKey) : []),
    fetchAgent: async (name, location) => (realtyKey ? fetchRealtyApiAgent({ name, location }, realtyKey) : null),
  };
}
