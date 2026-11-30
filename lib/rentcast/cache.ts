import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/lib/supabase/types';
import { propertyFactsFromUnknown, propertyFactsToJson, type PropertyFacts } from './facts';

export type PropertyFactStatus = 'ok' | 'not_found' | 'error';

export interface PropertyFactCacheRow {
  addressKey: string;
  queryAddress: string;
  status: PropertyFactStatus;
  facts: PropertyFacts | null;
  fetchedAt: string;
  httpStatus: number | null;
}

export type CacheReadResult =
  | { ok: true; row: PropertyFactCacheRow | null }
  | { ok: false };

export type ConsumeResult = 'consumed' | 'capped' | 'unavailable';

const STATUSES = new Set<PropertyFactStatus>(['ok', 'not_found', 'error']);

let loggedMissingSupabase = false;

function warnMissingSupabase(): void {
  if (loggedMissingSupabase) return;
  loggedMissingSupabase = true;
  console.error(
    '[rentcast] Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to cache property facts. Skipping RentCast.',
  );
}

function serverSupabase(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    warnMissingSupabase();
    return null;
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function rowFromDatabase(row: Database['public']['Tables']['property_fact_cache']['Row']): PropertyFactCacheRow | null {
  if (!STATUSES.has(row.status)) return null;
  const facts = row.facts === null ? null : propertyFactsFromUnknown(row.facts);
  return {
    addressKey: row.address_key,
    queryAddress: row.query_address,
    status: row.status,
    facts,
    fetchedAt: row.fetched_at,
    httpStatus: row.http_status,
  };
}

export async function readPropertyFactCache(addressKey: string): Promise<CacheReadResult> {
  try {
    const supabase = serverSupabase();
    if (!supabase) return { ok: false };
    const { data, error } = await supabase
      .from('property_fact_cache')
      .select('address_key, query_address, status, facts, fetched_at, http_status')
      .eq('address_key', addressKey)
      .maybeSingle();
    if (error) {
      console.error('[rentcast] cache read failed');
      return { ok: false };
    }
    if (!data) return { ok: true, row: null };
    const row = rowFromDatabase(data);
    if (!row) return { ok: true, row: null };
    return { ok: true, row };
  } catch {
    return { ok: false };
  }
}

export async function writePropertyFactCache(row: PropertyFactCacheRow): Promise<void> {
  const supabase = serverSupabase();
  if (!supabase) throw new Error('property fact cache is unavailable');
  const facts: Json | null = row.facts ? propertyFactsToJson(row.facts) : null;
  const { error } = await supabase.from('property_fact_cache').upsert(
    {
      address_key: row.addressKey,
      query_address: row.queryAddress,
      status: row.status,
      facts,
      fetched_at: row.fetchedAt,
      http_status: row.httpStatus,
    },
    { onConflict: 'address_key' },
  );
  if (error) {
    console.error('[rentcast] cache write failed');
    throw new Error('property fact cache write failed');
  }
}

export async function consumeRentCastRequest(monthKey: string): Promise<ConsumeResult> {
  try {
    const supabase = serverSupabase();
    if (!supabase) return 'unavailable';
    const { data, error } = await supabase.rpc('rentcast_try_consume_request', {
      target_month: monthKey,
    });
    if (error || typeof data !== 'number') return 'unavailable';
    if (data <= 0) return 'capped';
    return 'consumed';
  } catch {
    return 'unavailable';
  }
}
