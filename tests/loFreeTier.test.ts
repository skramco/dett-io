import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { EMBED_CALCULATOR_SLUGS } from '../lib/embed/catalog';
import {
  checkLoNmls,
  namesMatch,
  NMLS_CHECKS_PER_DAY,
  nmlsLookupFromEnv,
  runNmlsLookup,
  type NmlsCheckRow,
  type NmlsCheckStore,
  type NmlsLookup,
} from '../lib/lo/nmlsCheck';
import {
  freeCalculatorSlug,
  loHasFeature,
  loPlanTier,
  loTierCanPublish,
  UPGRADE_PROMPTS,
  visiblePicksForTier,
  type LoPaidFeature,
} from '../lib/lo/tier';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const PAID_FEATURES: LoPaidFeature[] = [
  'extra_calculators',
  'save_share',
  'lead_email',
  'analytics',
  'qr_codes',
  'flyers',
  'remove_branding',
];

const savedPicks = [
  { slug: 'affordability', sortOrder: 0 },
  { slug: 'refinance', sortOrder: 1 },
  { slug: 'mortgage-cost', sortOrder: 2 },
  { slug: 'rent-vs-buy', sortOrder: 3 },
];

describe('free plan limits', () => {
  it('derives the tier from billing: an ended paid plan is lapsed until the LO picks the free plan', () => {
    expect(loPlanTier({ billing_exempt: false, subscription_status: null })).toBe('free');
    expect(loPlanTier({ billing_exempt: false, subscription_status: 'canceled' })).toBe('lapsed');
    expect(loPlanTier({ billing_exempt: false, subscription_status: 'past_due' })).toBe('lapsed');
    expect(loPlanTier({ billing_exempt: false, subscription_status: 'canceled', free_plan_chosen: true })).toBe('free');
    // A pending downgrade keeps the paid plan until Stripe ends it.
    expect(loPlanTier({ billing_exempt: false, subscription_status: 'active', free_plan_chosen: true })).toBe('paid');
    expect(loTierCanPublish('lapsed')).toBe(false);
    expect(loTierCanPublish('free')).toBe(true);
    expect(loPlanTier({ billing_exempt: false, subscription_status: 'active' })).toBe('paid');
    expect(loPlanTier({ billing_exempt: true, subscription_status: null })).toBe('exempt');
  });

  it('shows exactly one calculator of the LO choice on a free page', () => {
    for (const slug of EMBED_CALCULATOR_SLUGS) {
      expect(visiblePicksForTier('free', savedPicks, slug)).toEqual([{ slug, sortOrder: 0 }]);
    }
    // No default: a free page with no valid pick shows no calculator and cannot publish.
    expect(visiblePicksForTier('free', savedPicks, 'not-real')).toEqual([]);
    expect(visiblePicksForTier('free', [], null)).toEqual([]);
    expect(freeCalculatorSlug(null)).toBeNull();
    expect(visiblePicksForTier('lapsed', savedPicks, 'refinance')).toEqual([]);
    expect(freeCalculatorSlug('  refinance ')).toBe('refinance');
    // Saved paid picks come back when the LO subscribes again.
    expect(visiblePicksForTier('paid', savedPicks, 'refinance')).toEqual(savedPicks);
    expect(visiblePicksForTier('exempt', savedPicks, 'refinance')).toEqual(savedPicks);
  });

  it('keeps Powered by Dett.io on every free page', () => {
    expect(read('lib/lo/display.ts')).toMatch(/plan === 'free'\s*\?\s*true/);
    expect(read('components/lo/LoEditor.tsx')).toContain("tier === 'free' || tier === 'lapsed' ? true : !removeBranding");
  });
});

describe('paid feature gating', () => {
  it('turns every paid feature off on free and on for paid and exempt pages', () => {
    for (const feature of PAID_FEATURES) {
      expect(loHasFeature('free', feature)).toBe(false);
      expect(loHasFeature('paid', feature)).toBe(true);
      expect(loHasFeature('exempt', feature)).toBe(true);
      expect(UPGRADE_PROMPTS[feature]).toMatch(/\$5 plan|Removing it/);
      expect(UPGRADE_PROMPTS[feature]).not.toMatch(/[—–]|plain english/i);
    }
    expect(UPGRADE_PROMPTS.flyers).toContain('first 2 property flyers are free on any plan');
    expect(UPGRADE_PROMPTS.remove_branding).toContain('$20/mo');
  });

  it('checks the plan on the server for share, leads and flyers', () => {
    expect(read('app/api/lo/share/route.ts')).toContain("loHasFeature(loPlanTier(profile), 'save_share')");
    expect(read('app/api/lo/result-lead/route.ts')).toContain("loHasFeature(loPlanTier(profileRow), 'lead_email')");
    for (const file of [
      'app/api/lo/property-pages/route.ts',
      'app/api/lo/flyers/agent/route.ts',
      'app/api/lo/flyers/lookup/route.ts',
      'app/api/lo/flyers/photos/route.ts',
    ]) {
      const source = read(file);
      expect(source).toContain('UPGRADE_PROMPTS.flyers');
      expect(source).toContain('{ status: 403 }');
    }
    expect(read('app/lo/[slug]/r/[id]/page.tsx')).toContain('canShare');
  });

  it('says no credit card is needed on sign-up and the landing page', () => {
    expect(read('components/lo/LoSignInForm.tsx')).toContain('No credit card needed.');
    expect(read('app/for-loan-officers/page.tsx')).toContain('No credit card needed.');
  });
});

/** In-memory profiles, check log and the unique verified NMLS ID index. */
function nmlsWorld(now: Date) {
  const verified = new Map<string, string>();
  const checks: NmlsCheckRow[] = [];
  const results = new Map<string, string>();
  const store: NmlsCheckStore = {
    async verifiedHolder(nmlsId) {
      return verified.get(nmlsId) ?? null;
    },
    async attemptsSince(profileId, since) {
      return checks.filter((row) => row.profile_id === profileId && new Date(row.checked_at) >= since).length;
    },
    async recordCheck(row) {
      checks.push(row);
    },
    async markVerified({ profileId, nmlsId }) {
      const holder = verified.get(nmlsId);
      if (holder && holder !== profileId) return 'duplicate';
      verified.set(nmlsId, profileId);
      return 'ok';
    },
    async saveResult({ profileId, result }) {
      results.set(profileId, result);
    },
  };
  return { store, verified, checks, results, now };
}

function feed(records: Record<string, { name: string; entityType?: 'individual' | 'company' }>): NmlsLookup & {
  calls: string[];
} {
  const calls: string[] = [];
  return {
    source: 'test-feed',
    calls,
    async lookup(nmlsId) {
      calls.push(nmlsId);
      const record = records[nmlsId];
      return record ? { nmlsId, name: record.name, entityType: record.entityType ?? 'individual' } : null;
    },
  };
}

const casey = {
  id: 'p1',
  individual_nmls_id: '1234567',
  full_name: 'Casey Rivera',
  nmls_verified_id: null,
  nmls_checked_at: null,
};

describe('one-time NMLS check', () => {
  const now = new Date('2026-12-04T12:00:00.000Z');

  it('verifies a matching ID and name once, and stores only the ID, the name and the result', async () => {
    const world = nmlsWorld(now);
    const lookup = feed({ '1234567': { name: 'Casey J. Rivera' } });
    const response = await checkLoNmls(casey, { store: world.store, lookup, now });
    expect(response).toMatchObject({ status: 200, body: { ok: true, result: 'verified', cached: false } });
    expect(world.verified.get('1234567')).toBe('p1');
    expect(world.results.get('p1')).toBe('verified');
    expect(world.checks).toEqual([
      {
        profile_id: 'p1',
        nmls_id: '1234567',
        submitted_name: 'Casey Rivera',
        result: 'verified',
        matched_name: 'Casey J. Rivera',
        source: 'test-feed',
        checked_at: now.toISOString(),
      },
    ]);
  });

  it('does not re-check a verified profile', async () => {
    const world = nmlsWorld(now);
    const lookup = feed({ '1234567': { name: 'Casey Rivera' } });
    const response = await checkLoNmls(
      { ...casey, nmls_verified_id: '1234567', nmls_checked_at: '2026-12-01T00:00:00.000Z' },
      { store: world.store, lookup, now },
    );
    expect(response).toMatchObject({ status: 200, body: { result: 'verified', cached: true, checkedAt: '2026-12-01T00:00:00.000Z' } });
    expect(lookup.calls).toEqual([]);
    expect(world.checks).toEqual([]);
  });

  it('never calls the check from page views', () => {
    for (const file of ['lib/lo/loadLoPage.ts', 'lib/lo/display.ts', 'app/lo/[slug]/page.tsx']) {
      expect(read(file)).not.toMatch(/nmlsCheck|checkLoNmls|nmls-check/);
    }
  });

  it('keeps the page private on a name mismatch or a missing record', async () => {
    const world = nmlsWorld(now);
    const lookup = feed({
      '1234567': { name: 'Jordan Hale' },
      '2222222': { name: 'Casey Rivera', entityType: 'company' },
    });
    const mismatch = await checkLoNmls(casey, { store: world.store, lookup, now });
    expect(mismatch).toMatchObject({ status: 200, body: { result: 'mismatch' } });
    if (mismatch.status === 200) expect(mismatch.body.message).toContain('support@dett.io');
    expect(world.verified.size).toBe(0);
    expect(world.checks[0].matched_name).toBeNull();

    const missing = await checkLoNmls({ ...casey, individual_nmls_id: '9999999' }, { store: world.store, lookup, now });
    expect(missing).toMatchObject({ body: { result: 'not_found' } });
    const company = await checkLoNmls({ ...casey, individual_nmls_id: '2222222' }, { store: world.store, lookup, now });
    expect(company).toMatchObject({ body: { result: 'not_found' } });
    expect(world.verified.size).toBe(0);
  });

  it('fails closed on an outage, a timeout, or no configured feed', async () => {
    const world = nmlsWorld(now);
    const down: NmlsLookup = {
      source: 'test-feed',
      async lookup() {
        throw new Error('503');
      },
    };
    expect(await checkLoNmls(casey, { store: world.store, lookup: down, now })).toMatchObject({
      body: { result: 'unavailable' },
    });

    const hang: NmlsLookup = {
      source: 'test-feed',
      lookup: () => new Promise(() => undefined),
    };
    expect(await runNmlsLookup({ nmlsId: '1234567', name: 'Casey Rivera' }, hang, 10)).toEqual({
      result: 'unavailable',
      matchedName: null,
      source: 'test-feed',
    });

    expect(await runNmlsLookup({ nmlsId: '1234567', name: 'Casey Rivera' }, null)).toMatchObject({
      result: 'unavailable',
      source: 'not-configured',
    });
    expect(nmlsLookupFromEnv({})).toBeNull();
    expect(nmlsLookupFromEnv({ NMLS_LOOKUP_URL: 'http://insecure.example', NMLS_LOOKUP_TOKEN: 't' })).toBeNull();
    expect(world.verified.size).toBe(0);
  });

  it('treats a bad feed response as unavailable', async () => {
    const fetchMock = vi.fn(async () => new Response('{"nope":true}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const lookup = nmlsLookupFromEnv({ NMLS_LOOKUP_URL: 'https://feed.example/v1', NMLS_LOOKUP_TOKEN: 'secret' });
      expect(lookup).not.toBeNull();
      expect(await runNmlsLookup({ nmlsId: '1234567', name: 'Casey Rivera' }, lookup)).toMatchObject({
        result: 'unavailable',
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url] = fetchMock.mock.calls[0] as unknown as [string];
      expect(url).toBe('https://feed.example/v1/1234567');
      expect(url).not.toContain('nmlsconsumeraccess');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('refuses an NMLS ID that already backs another account', async () => {
    const world = nmlsWorld(now);
    world.verified.set('1234567', 'p1');
    const lookup = feed({ '1234567': { name: 'Casey Rivera' } });
    const duplicate = await checkLoNmls({ ...casey, id: 'p2' }, { store: world.store, lookup, now });
    expect(duplicate).toMatchObject({ status: 200, body: { result: 'duplicate' } });
    expect(lookup.calls).toEqual([]);
    expect(world.verified.get('1234567')).toBe('p1');
    expect(read('lib/supabase/lo-free-tier.sql')).toContain('CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_nmls_verified_id_key');
  });

  it('caps deliberate retries per day', async () => {
    const world = nmlsWorld(now);
    const lookup = feed({});
    for (let i = 0; i < NMLS_CHECKS_PER_DAY; i += 1) {
      expect(await checkLoNmls(casey, { store: world.store, lookup, now })).toMatchObject({ status: 200 });
    }
    expect(await checkLoNmls(casey, { store: world.store, lookup, now })).toMatchObject({ status: 429 });
    expect(lookup.calls).toHaveLength(NMLS_CHECKS_PER_DAY);
    const tomorrow = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    expect(await checkLoNmls(casey, { store: world.store, lookup, now: tomorrow })).toMatchObject({ status: 200 });
  });

  it('matches first and last names and ignores middle names, accents and suffixes', () => {
    expect(namesMatch('Casey Rivera', 'CASEY A RIVERA')).toBe(true);
    expect(namesMatch('José Núñez Jr.', 'Jose Nunez')).toBe(true);
    expect(namesMatch('Casey Rivera', 'Casey Riviera')).toBe(false);
    expect(namesMatch('Casey', 'Casey Rivera')).toBe(false);
    expect(namesMatch('Rivera Casey', 'Casey Rivera')).toBe(false);
  });

  it('rejects an incomplete profile before any lookup', async () => {
    const world = nmlsWorld(now);
    const lookup = feed({});
    expect(await checkLoNmls({ ...casey, full_name: 'Casey' }, { store: world.store, lookup, now })).toMatchObject({ status: 400 });
    expect(await checkLoNmls({ ...casey, individual_nmls_id: 'abc' }, { store: world.store, lookup, now })).toMatchObject({ status: 400 });
    expect(lookup.calls).toEqual([]);
  });
});
