import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  REALTOR_SESSION_MS,
  hashCode,
  hashSessionToken,
  realtorEmailForToken,
  requestRealtorCode,
  verifyRealtorCode,
  type RealtorCodeSend,
  type RealtorCodeStore,
  type RealtorSessionStore,
} from '../lib/realtor/auth';
import { buildRealtorInsights, listingKey, type RealtorFlyerRow } from '../lib/realtor/insights';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

function memoryCodes(): RealtorCodeStore & { rows: RealtorCodeSend[] } {
  const rows: RealtorCodeSend[] = [];
  return {
    rows,
    async recentSends(email, since) {
      return rows.filter((row) => row.email === email && row.sentAt >= since).map((row) => ({ ...row }));
    },
    async recordSend({ email, salt, hash, sentAt }) {
      const row = { id: `c${rows.length + 1}`, email, salt, hash, sentAt, failedAttempts: 0, invalidatedAt: null };
      rows.push(row);
      return { ...row };
    },
    async addFailure(id) {
      const row = rows.find((item) => item.id === id)!;
      row.failedAttempts += 1;
      return row.failedAttempts;
    },
    async markInvalid(id, at) {
      rows.find((item) => item.id === id)!.invalidatedAt = at;
    },
    async deleteOlderThan(before) {
      for (let i = rows.length - 1; i >= 0; i -= 1) if (rows[i].sentAt < before) rows.splice(i, 1);
    },
  };
}

function memorySessions(): RealtorSessionStore & { rows: Map<string, { email: string; expiresAt: number }> } {
  const rows = new Map<string, { email: string; expiresAt: number }>();
  return {
    rows,
    async create({ tokenHash, email, expiresAt }) {
      rows.set(tokenHash, { email, expiresAt });
    },
    async find(tokenHash, now) {
      const row = rows.get(tokenHash);
      return row && row.expiresAt > now ? row.email : null;
    },
    async remove(tokenHash) {
      rows.delete(tokenHash);
    },
    async deleteExpired(now) {
      for (const [key, row] of rows) if (row.expiresAt <= now) rows.delete(key);
    },
  };
}

describe('realtor sign-in', () => {
  const now = Date.UTC(2026, 11, 18, 12);

  it('mails a code only to an email that a flyer shows, and answers the same either way', async () => {
    const codes = memoryCodes();
    const mailed: string[] = [];
    const deps = {
      codes,
      hasFlyers: async (email: string) => email === 'agent@realty.com',
      mail: async (email: string) => {
        mailed.push(email);
        return true;
      },
      newCode: () => '123456',
    };
    const stranger = await requestRealtorCode('someone@else.com', deps, now);
    const agent = await requestRealtorCode(' Agent@Realty.com ', deps, now);
    expect(stranger).toEqual(agent);
    expect(mailed).toEqual(['agent@realty.com']);
    expect(codes.rows).toHaveLength(1);
    // Only a salted hash is stored.
    expect(JSON.stringify(codes.rows)).not.toContain('123456');
  });

  it('rejects a bad email', async () => {
    const result = await requestRealtorCode('nope', { codes: memoryCodes(), hasFlyers: async () => true, mail: async () => true }, now);
    expect(result.status).toBe(400);
  });

  it('waits 60 seconds between codes', async () => {
    const deps = { codes: memoryCodes(), hasFlyers: async () => true, mail: async () => true, newCode: () => '111111' };
    await requestRealtorCode('a@b.co', deps, now);
    const again = await requestRealtorCode('a@b.co', deps, now + 10_000);
    expect(again).toEqual({ status: 200, body: { ok: true, retryAfterSeconds: 50 } });
    expect(deps.codes.rows).toHaveLength(1);
  });

  it('signs in with the right code and starts a 30-day session', async () => {
    const codes = memoryCodes();
    const sessions = memorySessions();
    await requestRealtorCode('a@b.co', { codes, hasFlyers: async () => true, mail: async () => true, newCode: () => '424242' }, now);
    const wrong = await verifyRealtorCode('a@b.co', '000000', { codes, sessions }, now + 1000);
    expect(wrong.status).toBe(400);
    const right = await verifyRealtorCode('a@b.co', '424242', { codes, sessions, newToken: () => 'token-1' }, now + 2000);
    expect(right.status).toBe(200);
    if (right.status !== 200) return;
    expect(right.session.expiresAt).toBe(now + 2000 + REALTOR_SESSION_MS);
    expect(sessions.rows.has('token-1')).toBe(false);
    expect(sessions.rows.has(hashSessionToken('token-1'))).toBe(true);
    expect(await realtorEmailForToken('token-1', sessions, now + 5000)).toBe('a@b.co');
    expect(await realtorEmailForToken('token-1', sessions, now + 2000 + REALTOR_SESSION_MS)).toBeNull();
    // A used code does not work twice.
    expect((await verifyRealtorCode('a@b.co', '424242', { codes, sessions }, now + 3000)).status).toBe(400);
  });

  it('retires a code after 5 wrong tries and after 10 minutes', async () => {
    const codes = memoryCodes();
    const sessions = memorySessions();
    const deps = { codes, hasFlyers: async () => true, mail: async () => true, newCode: () => '777777' };
    await requestRealtorCode('a@b.co', deps, now);
    for (let i = 0; i < 5; i += 1) await verifyRealtorCode('a@b.co', '000001', { codes, sessions }, now + 1000);
    expect((await verifyRealtorCode('a@b.co', '777777', { codes, sessions }, now + 2000)).status).toBe(400);

    await requestRealtorCode('a@b.co', deps, now + 120_000);
    expect((await verifyRealtorCode('a@b.co', '777777', { codes, sessions }, now + 120_000 + 10 * 60 * 1000)).status).toBe(400);
  });

  it('hashes codes with salt and email', () => {
    expect(hashCode('s1', 'a@b.co', '123456')).not.toBe(hashCode('s2', 'a@b.co', '123456'));
    expect(hashCode('s1', 'a@b.co', '123456')).not.toBe(hashCode('s1', 'c@b.co', '123456'));
  });
});

function row(overrides: Partial<RealtorFlyerRow> & { address?: string; mls?: string | null; price?: number }): RealtorFlyerRow {
  const { address = '12 Oak St, Austin, TX 78701', mls = 'A100', price = 500000, ...rest } = overrides;
  return {
    page_id: '11111111-1111-4111-8111-111111111111',
    published_at: '2026-12-01T00:00:00Z',
    expires_at: '2027-01-15T00:00:00Z',
    flyer: {
      address,
      mlsNumber: mls,
      listPrice: price,
      photos: ['https://img.example.com/1.jpg'],
      realtor: { name: 'Pat Agent', email: 'pat@realty.com', license: 'TX123' },
    },
    lo_slug: 'jane-doe',
    lo_name: 'Jane Doe',
    lo_company: 'Acme Mortgage',
    lo_nmls_id: '12345',
    lo_photo_url: null,
    lo_published: true,
    views: 10,
    qr_views: 2,
    views_30d: 4,
    last_view_at: '2026-12-17T00:00:00Z',
    ...rest,
  };
}

describe('realtor insights', () => {
  const now = new Date('2026-12-18T00:00:00Z');

  it('groups flyers by listing and ranks loan officers by views', () => {
    const insights = buildRealtorInsights(
      [
        row({}),
        row({ page_id: '22222222-2222-4222-8222-222222222222', lo_slug: 'sam-lo', lo_name: 'Sam Lo', views: '25', views_30d: '20', qr_views: 0 }),
        row({ page_id: '33333333-3333-4333-8333-333333333333', address: '9 Elm Rd, Austin, TX 78702', mls: 'B200', views: 3, expires_at: '2026-12-01T00:00:00Z' }),
      ],
      now,
    );
    expect(insights.agentName).toBe('Pat Agent');
    expect(insights.totals).toEqual({ listings: 2, officers: 2, liveFlyers: 2, views: 38, views30d: 28, qrViews: 4 });
    expect(insights.listings[0].address).toBe('12 Oak St, Austin, TX 78701');
    expect(insights.listings[0].promotions.map((p) => p.officer.name)).toEqual(['Sam Lo', 'Jane Doe']);
    expect(insights.listings[0].promotions[0].flyerUrl).toContain('/lo/sam-lo/p/');
    const expired = insights.listings[1].promotions[0];
    expect(expired.live).toBe(false);
    expect(expired.flyerUrl).toBeNull();
    expect(insights.officers.map((o) => [o.officer.name, o.listings, o.flyers, o.views])).toEqual([
      ['Sam Lo', 1, 1, 25],
      ['Jane Doe', 2, 2, 13],
    ]);
  });

  it('hides links to an unpublished officer page', () => {
    const insights = buildRealtorInsights([row({ lo_published: false })], now);
    expect(insights.listings[0].promotions[0].officer.pageUrl).toBeNull();
    expect(insights.listings[0].promotions[0].flyerUrl).toBeNull();
  });

  it('matches a listing by MLS number, or by a normalized address', () => {
    expect(listingKey('12 Oak St', ' a100 ')).toBe('mls:A100');
    expect(listingKey('12 Oak St., Austin,  TX', null)).toBe(listingKey('12 oak st austin tx', null));
  });

  it('skips rows without a usable flyer', () => {
    expect(buildRealtorInsights([row({ flyer: null })], now).listings).toEqual([]);
  });
});

describe('realtor insights SQL and copy', () => {
  const sql = read('lib/supabase/realtor-insights.sql');

  it('keeps realtor tables and functions service-role only', () => {
    expect(sql).toContain('REVOKE ALL ON TABLE realtor_sign_in_codes FROM PUBLIC, anon, authenticated');
    expect(sql).toContain('REVOKE ALL ON TABLE realtor_sessions FROM PUBLIC, anon, authenticated');
    expect(sql).toContain('REVOKE ALL ON FUNCTION realtor_listing_flyers(TEXT) FROM PUBLIC, anon, authenticated');
    expect(sql).toContain('REVOKE ALL ON FUNCTION realtor_email_has_flyers(TEXT) FROM PUBLIC, anon, authenticated');
  });

  it('only widens the match by license when the agent name also matches an email-matched flyer', () => {
    expect(sql).toMatch(/JOIN agents a\s+ON upper\(regexp_replace\(p\.flyer->'realtor'->>'license'/);
    expect(sql).toMatch(/AND lower\(regexp_replace\(btrim\(p\.flyer->'realtor'->>'name'\)/);
  });

  it('offers no leads or perks to Realtors', () => {
    const copy = read('lib/realtor/copy.ts');
    expect(copy).toContain('not given in exchange for referrals');
    expect(copy).toContain('no leads, discounts or other benefits');
    const dashboard = read('components/realtor/RealtorDashboard.tsx');
    expect(dashboard).not.toMatch(/lead/i);
  });
});

describe('demo flyers', () => {
  it('treats DEMO- MLS numbers as demo flyers that search engines skip', async () => {
    const { isDemoFlyer } = await import('../lib/lo/flyer');
    expect(isDemoFlyer({ mlsNumber: 'DEMO-A1001' })).toBe(true);
    expect(isDemoFlyer({ mlsNumber: 'A1001' })).toBe(false);
    expect(isDemoFlyer({ mlsNumber: null })).toBe(false);
    expect(read('app/lo/[slug]/p/[pageId]/page.tsx')).toContain('if (isDemoFlyer(flyer)) return { title: flyerSeoTitle(flyer), robots: NO_INDEX };');
  });
});
