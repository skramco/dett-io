import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TECHNOLOGY_LINE } from '../lib/lo/compliance';
import { resolveLoPlan } from '../lib/lo/editorPlan';
import { picksForResolvedPlan, showPoweredBy, trimCalculatorPicks } from '../lib/lo/entitlements';
import { propertyPageAccess, propertyPageExpiresAt, propertyPageRedirectPath } from '../lib/lo/propertyPages';
import {
  FLYER_NEEDS_CREDITS,
  FlyerQuotaChangedError,
  flyerChargeFor,
  flyersCovered,
  freeFlyersLeft,
  publishFlyer,
  type PublishFlyerDeps,
} from '../lib/lo/flyerPricing';
import type { LoCalculatorPick } from '../lib/lo/profile';

const root = path.join(__dirname, '..');

function picks(slugs: string[]): LoCalculatorPick[] {
  return slugs.map((calculator_slug, sort_order) => ({ calculator_slug, sort_order }));
}

describe('v2 plan resolution', () => {
  it('switches to all extras at 3 and leaves a none selection for the caller to trim', () => {
    expect(resolveLoPlan({ billing: 'monthly', addon: 'each', pickCount: 7, removeBranding: false }).addon).toBe('all');
    expect(resolveLoPlan({ billing: 'monthly', addon: 'each', pickCount: 6, removeBranding: false })).toMatchObject({
      addon: 'each',
      extraQuantity: 2,
    });
    expect(resolveLoPlan({ billing: 'monthly', addon: 'each', pickCount: 4, removeBranding: false }).addon).toBe('none');
    expect(resolveLoPlan({ billing: 'annual', addon: 'all', pickCount: 4, removeBranding: false }).addon).toBe('all');
    expect(resolveLoPlan({ billing: 'monthly', addon: 'none', pickCount: 8, removeBranding: false }).addon).toBe('none');
  });

  it('keeps the first 4 picks with Affordability first', () => {
    const trimmed = trimCalculatorPicks(
      picks(['refinance', 'affordability', 'mortgage-cost', 'down-payment', 'rent-vs-buy']),
      4,
    );
    expect(trimmed.map((pick) => pick.calculator_slug)).toEqual([
      'affordability',
      'refinance',
      'mortgage-cost',
      'down-payment',
    ]);
    const plan = resolveLoPlan({ billing: 'monthly', addon: 'none', pickCount: 8, removeBranding: false });
    expect(picksForResolvedPlan(picks(['rent-vs-buy', 'affordability', 'refinance']), plan)).toHaveLength(3);
  });
});

/**
 * In-memory model of lo_publish_flyer: free flyers counted per NMLS ID in a
 * usage table that outlives profiles, and bought credit per profile.
 */
function flyerWorld() {
  const usage: { nmlsId: string; profileId: string | null; charge: 'free' | 'credit' }[] = [];
  const credit = new Map<string, number>();
  let nextPage = 0;

  function depsFor(account: { profileId: string; nmlsId: string; email: string }): PublishFlyerDeps {
    const freeUsed = () => usage.filter((row) => row.nmlsId === account.nmlsId && row.charge === 'free').length;
    const insert = (charge: 'free' | 'credit') => {
      usage.push({ nmlsId: account.nmlsId, profileId: account.profileId, charge });
      nextPage += 1;
      return `page-${nextPage}`;
    };
    return {
      async usage() {
        return { freeUsed: freeUsed(), creditCents: credit.get(account.profileId) ?? 0 };
      },
      async publishFree() {
        if (freeUsed() >= 2) throw new FlyerQuotaChangedError();
        return insert('free');
      },
      async publishWithCredit() {
        const balance = credit.get(account.profileId) ?? 0;
        if (balance < 200) throw new FlyerQuotaChangedError();
        credit.set(account.profileId, balance - 200);
        return insert('credit');
      },
      async insertExempt() {
        nextPage += 1;
        return `page-${nextPage}`;
      },
    };
  }

  return {
    usage,
    credit,
    depsFor,
    deleteProfile(profileId: string) {
      // lo_flyer_usage.profile_id is ON DELETE SET NULL, so the NMLS count stays.
      for (const row of usage) if (row.profileId === profileId) row.profileId = null;
      credit.delete(profileId);
    },
  };
}

describe('property flyer pricing', () => {
  it('makes the first two flyers free, then $2 of bought credit each', () => {
    expect(freeFlyersLeft(0)).toBe(2);
    expect(freeFlyersLeft(1)).toBe(1);
    expect(freeFlyersLeft(2)).toBe(0);
    expect(freeFlyersLeft(9)).toBe(0);
    expect(flyerChargeFor({ freeUsed: 0, creditCents: 0 })).toBe('free');
    expect(flyerChargeFor({ freeUsed: 1, creditCents: 0 })).toBe('free');
    expect(flyerChargeFor({ freeUsed: 2, creditCents: 0 })).toBeNull();
    expect(flyerChargeFor({ freeUsed: 2, creditCents: 199 })).toBeNull();
    expect(flyerChargeFor({ freeUsed: 2, creditCents: 200 })).toBe('credit');
    expect(flyerChargeFor({ freeUsed: 0, creditCents: 2000 })).toBe('free');
    expect(flyersCovered(0)).toBe(0);
    expect(flyersCovered(199)).toBe(0);
    expect(flyersCovered(2000)).toBe(10);
  });

  it('asks for credits on the third flyer when the balance is empty', async () => {
    const world = flyerWorld();
    const deps = world.depsFor({ profileId: 'p1', nmlsId: '1234567', email: 'casey@example.com' });
    expect(await publishFlyer({ exempt: false }, deps)).toMatchObject({ ok: true, charged: 'free', freeLeft: 1 });
    expect(await publishFlyer({ exempt: false }, deps)).toMatchObject({ ok: true, charged: 'free', freeLeft: 0 });
    expect(await publishFlyer({ exempt: false }, deps)).toEqual({ ok: false, error: FLYER_NEEDS_CREDITS, needsCredits: true });
    expect(world.usage).toHaveLength(2);
  });

  it('spends $2 of credit per flyer after the free ones, and stops when it runs out', async () => {
    const world = flyerWorld();
    world.credit.set('p1', 450);
    const deps = world.depsFor({ profileId: 'p1', nmlsId: '1234567', email: 'casey@example.com' });
    await publishFlyer({ exempt: false }, deps);
    await publishFlyer({ exempt: false }, deps);
    expect(world.credit.get('p1')).toBe(450);
    expect(await publishFlyer({ exempt: false }, deps)).toMatchObject({ charged: 'credit' });
    expect(await publishFlyer({ exempt: false }, deps)).toMatchObject({ charged: 'credit' });
    expect(world.credit.get('p1')).toBe(50);
    expect(await publishFlyer({ exempt: false }, deps)).toMatchObject({ ok: false, needsCredits: true });
    expect(world.credit.get('p1')).toBe(50);
  });

  it('never charges or counts an exempt sample page', async () => {
    const world = flyerWorld();
    const deps = world.depsFor({ profileId: 'sample', nmlsId: '0000001', email: 'sample@example.com' });
    for (let i = 0; i < 4; i += 1) {
      expect(await publishFlyer({ exempt: true }, deps)).toMatchObject({ ok: true, charged: 'exempt' });
    }
    expect(world.usage).toEqual([]);
  });

  it('keys free flyers by NMLS ID, so a changed email or a new account does not reset them', async () => {
    const world = flyerWorld();
    const original = world.depsFor({ profileId: 'p1', nmlsId: '1234567', email: 'casey@example.com' });
    await publishFlyer({ exempt: false }, original);
    await publishFlyer({ exempt: false }, original);

    // Same account, new email: still no free flyers left.
    const newEmail = world.depsFor({ profileId: 'p1', nmlsId: '1234567', email: 'casey.new@example.com' });
    expect(await publishFlyer({ exempt: false }, newEmail)).toMatchObject({ needsCredits: true });

    // The account is deleted and a new account later gets the same NMLS ID approved.
    world.deleteProfile('p1');
    const second = world.depsFor({ profileId: 'p2', nmlsId: '1234567', email: 'other@example.com' });
    expect(await publishFlyer({ exempt: false }, second)).toMatchObject({ needsCredits: true });
    world.credit.set('p2', 200);
    expect(await publishFlyer({ exempt: false }, second)).toMatchObject({ charged: 'credit' });

    // A different NMLS ID gets its own two.
    const someoneElse = world.depsFor({ profileId: 'p3', nmlsId: '7654321', email: 'casey@example.com' });
    expect(await publishFlyer({ exempt: false }, someoneElse)).toMatchObject({ charged: 'free' });
  });

  it('re-prices when two accounts race for the last free flyer', async () => {
    const world = flyerWorld();
    world.credit.set('p1', 200);
    const a = world.depsFor({ profileId: 'p1', nmlsId: '1234567', email: 'a@example.com' });
    await publishFlyer({ exempt: false }, a);
    // Stale usage read: the deps say one free flyer is left, but another request takes it first.
    const raced: PublishFlyerDeps = {
      ...a,
      usage: (() => {
        let calls = 0;
        return async () => {
          calls += 1;
          if (calls === 1) {
            await a.publishFree();
            return { freeUsed: 1, creditCents: 200 };
          }
          return a.usage();
        };
      })(),
    };
    expect(await publishFlyer({ exempt: false }, raced)).toMatchObject({ ok: true, charged: 'credit' });
    expect(world.usage.filter((row) => row.charge === 'free')).toHaveLength(2);
    expect(world.credit.get('p1')).toBe(0);
  });

  it('enforces the same rule in the pasteable SQL, keyed and locked by NMLS ID', () => {
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-free-tier.sql'), 'utf8');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS lo_flyer_usage');
    expect(sql).toContain('profile_id UUID REFERENCES lo_profiles(id) ON DELETE SET NULL');
    expect(sql).toContain("pg_advisory_xact_lock(hashtextextended('lo_flyer_nmls:' || nmls, 0))");
    expect(sql).toContain("WHERE nmls_id = nmls AND charge = 'free'");
    expect(sql).toContain('IF used >= 2 THEN');
    expect(sql).toContain('CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_nmls_verified_id_key');
    expect(sql).toContain('DROP FUNCTION IF EXISTS lo_claim_top_up');
    expect(sql).not.toMatch(/[—–]/);
  });
});

describe('property page expiry', () => {
  it('lives 45 days, then redirects to the officer page, and keeps the not-a-lender line', () => {
    const now = new Date('2026-11-30T00:00:00.000Z');
    expect(propertyPageExpiresAt(now).toISOString()).toBe('2027-01-14T00:00:00.000Z');
    expect(propertyPageAccess({ expiresAt: '2026-11-29T00:00:00.000Z', now })).toBe('expired');
    expect(propertyPageAccess({ expiresAt: '2026-12-30T00:00:00.000Z', now })).toBe('live');
    expect(propertyPageRedirectPath('casey-rivera')).toBe('/lo/casey-rivera');
    for (const file of ['app/lo/[slug]/p/[pageId]/page.tsx', 'app/lo/[slug]/p/[pageId]/print/page.tsx']) {
      const source = readFileSync(path.join(root, file), 'utf8');
      expect(source).toContain("model.kind === 'expired') redirect(propertyPageRedirectPath(slug))");
    }
    const print = readFileSync(path.join(root, 'components/lo/flyer/FlyerPrintSheet.tsx'), 'utf8');
    expect(print).toContain('TECHNOLOGY_LINE');
    expect(print).toContain('NOT_A_COMMITMENT_LINE');
    expect(TECHNOLOGY_LINE).toContain('not a lender');
    expect(showPoweredBy({ billingExempt: true, hidePoweredBy: true })).toBe(true);
    expect(showPoweredBy({ billingExempt: false, hidePoweredBy: true })).toBe(false);
  });
});
