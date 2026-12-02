import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TECHNOLOGY_LINE } from '../lib/lo/compliance';
import { creditNeedsFollowUpTopUp, creditPublishDecision } from '../lib/lo/credits';
import { resolveLoPlan } from '../lib/lo/editorPlan';
import { picksForResolvedPlan, showPoweredBy, trimCalculatorPicks } from '../lib/lo/entitlements';
import { propertyPageAccess, propertyPageExpiresAt, propertyPageRedirectPath } from '../lib/lo/propertyPages';
import { publishPropertyPage } from '../lib/lo/publishPropertyPage';
import type { LoCalculatorPick } from '../lib/lo/profile';

const root = path.join(__dirname, '..');

function picks(slugs: string[]): LoCalculatorPick[] {
  return slugs.map((calculator_slug, sort_order) => ({ calculator_slug, sort_order }));
}

describe('v2 plan resolution', () => {
  it('switches to all extras at 3 and leaves a none selection for the caller to trim', () => {
    expect(resolveLoPlan({ billing: 'monthly', addon: 'each', pickCount: 7, removeBranding: false, autoTopUp: true }).addon).toBe('all');
    expect(resolveLoPlan({ billing: 'monthly', addon: 'each', pickCount: 6, removeBranding: false, autoTopUp: true })).toMatchObject({
      addon: 'each',
      extraQuantity: 2,
    });
    expect(resolveLoPlan({ billing: 'monthly', addon: 'each', pickCount: 4, removeBranding: false, autoTopUp: true }).addon).toBe('none');
    expect(resolveLoPlan({ billing: 'annual', addon: 'all', pickCount: 4, removeBranding: false, autoTopUp: true }).addon).toBe('all');
    expect(resolveLoPlan({ billing: 'monthly', addon: 'none', pickCount: 8, removeBranding: false, autoTopUp: true }).addon).toBe('none');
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
    const plan = resolveLoPlan({ billing: 'monthly', addon: 'none', pickCount: 8, removeBranding: false, autoTopUp: true });
    expect(picksForResolvedPlan(picks(['rent-vs-buy', 'affordability', 'refinance']), plan)).toHaveLength(3);
  });
});

describe('property-page credits', () => {
  it('tops up below $15, debits when covered, and blocks a failed charge', () => {
    expect(creditPublishDecision({ balanceCents: 1499, autoTopUp: true })).toBe('top_up');
    expect(creditPublishDecision({ balanceCents: 1500, autoTopUp: true })).toBe('debit');
    expect(creditPublishDecision({ balanceCents: 199, autoTopUp: false })).toBe('insufficient');
    expect(creditPublishDecision({ balanceCents: 200, autoTopUp: false })).toBe('debit');
    expect(creditNeedsFollowUpTopUp(1300, true)).toBe(true);
    expect(creditNeedsFollowUpTopUp(1500, true)).toBe(false);
  });

  it('does not publish when the top-up charge fails and still publishes for an exempt page', async () => {
    const calls: string[] = [];
    const blocked = await publishPropertyPage(
      { exempt: false, balanceCents: 100, autoTopUp: true, attemptKey: 'a' },
      {
        claimTopUp: async () => true,
        releaseTopUp: async () => {
          calls.push('release');
        },
        chargeTopUp: async () => null,
        grantTopUp: async () => {
          calls.push('grant');
        },
        markTopUpFailed: async () => {
          calls.push('failed');
        },
        clearTopUpFailed: async () => undefined,
        debit: async () => {
          calls.push('debit');
          return 'page';
        },
        insertExempt: async () => 'exempt-page',
        sendReceipt: async () => undefined,
      },
    );
    expect(blocked.ok).toBe(false);
    expect(calls).toEqual(['failed', 'release']);

    const exempt = await publishPropertyPage(
      { exempt: true, balanceCents: 0, autoTopUp: false, attemptKey: 'b' },
      {
        claimTopUp: async () => false,
        releaseTopUp: async () => undefined,
        chargeTopUp: async () => null,
        grantTopUp: async () => undefined,
        markTopUpFailed: async () => undefined,
        clearTopUpFailed: async () => undefined,
        debit: async () => 'should-not',
        insertExempt: async () => 'exempt-page',
        sendReceipt: async () => undefined,
      },
    );
    expect(exempt).toEqual({ ok: true, pageId: 'exempt-page' });
  });

  it('keeps a published page when the follow-up top-up fails', async () => {
    const page = await publishPropertyPage(
      { exempt: false, balanceCents: 1500, autoTopUp: true, attemptKey: 'c' },
      {
        claimTopUp: async () => true,
        releaseTopUp: async () => undefined,
        chargeTopUp: async () => null,
        grantTopUp: async () => undefined,
        markTopUpFailed: async () => undefined,
        clearTopUpFailed: async () => undefined,
        debit: async () => 'page-1',
        insertExempt: async () => 'nope',
        sendReceipt: async () => undefined,
      },
    );
    expect(page).toEqual({ ok: true, pageId: 'page-1' });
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
