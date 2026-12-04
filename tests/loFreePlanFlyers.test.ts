import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { flyerAccess } from '../lib/lo/flyerAccess';
import { FLYER_NEEDS_PAID_PLAN, publishFlyer, type PublishFlyerDeps } from '../lib/lo/flyerPricing';

function deps(state: { freeUsed: number; creditCents: number }): PublishFlyerDeps & { published: string[] } {
  const published: string[] = [];
  return {
    published,
    async usage() {
      return { ...state };
    },
    async publishFree() {
      state.freeUsed += 1;
      published.push('free');
      return `page-${published.length}`;
    },
    async publishWithCredit() {
      state.creditCents -= 200;
      published.push('credit');
      return `page-${published.length}`;
    },
    async insertExempt() {
      return 'sample';
    },
  };
}

describe('flyers on the free plan', () => {
  it('gives the free plan its 2 free flyers and then asks for the paid plan', async () => {
    const world = deps({ freeUsed: 0, creditCents: 2000 });
    expect(await publishFlyer({ exempt: false, creditAllowed: false }, world)).toMatchObject({ ok: true, charged: 'free' });
    expect(await publishFlyer({ exempt: false, creditAllowed: false }, world)).toMatchObject({ ok: true, charged: 'free' });
    // Even with credit on the account, the free plan cannot spend it.
    expect(await publishFlyer({ exempt: false, creditAllowed: false }, world)).toEqual({
      ok: false,
      error: FLYER_NEEDS_PAID_PLAN,
      upgrade: true,
    });
    expect(world.published).toEqual(['free', 'free']);
    // The paid plan keeps going at $2 of credit each.
    expect(await publishFlyer({ exempt: false }, world)).toMatchObject({ ok: true, charged: 'credit' });
  });

  it('decides who can use the flyer tools', () => {
    expect(flyerAccess('paid', 9)).toBe('full');
    expect(flyerAccess('exempt', null)).toBe('full');
    expect(flyerAccess('free', 0)).toBe('free_only');
    expect(flyerAccess('free', 1)).toBe('free_only');
    expect(flyerAccess('free', 2)).toBe('none');
    expect(flyerAccess('free', null)).toBe('free_only');
    expect(flyerAccess('lapsed', 0)).toBe('none');
  });

  it('enforces the same rule in the database and every flyer route', () => {
    const root = path.join(__dirname, '..');
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-free-tier.sql'), 'utf8');
    expect(sql).toContain("charge_kind <> 'free' OR NOT (status IS NULL OR free_chosen IS TRUE)");
    const publish = readFileSync(path.join(root, 'app/api/lo/property-pages/route.ts'), 'utf8');
    expect(publish).toContain("const creditAllowed = loHasFeature(tier, 'flyers');");
    expect(publish).toContain('{ exempt, creditAllowed }');
    for (const route of ['lookup', 'photos', 'agent']) {
      const source = readFileSync(path.join(root, `app/api/lo/flyers/${route}/route.ts`), 'utf8');
      expect(source, route).toContain("flyerAccessForProfile(profile, createServiceRoleClient())) === 'none'");
    }
    const credits = readFileSync(path.join(root, 'app/api/lo/credits/route.ts'), 'utf8');
    expect(credits).toContain("if (!loHasFeature(tier, 'flyers'))");
  });
});
