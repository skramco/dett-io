import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADMIN_ACT_AS_COOKIE, ADMIN_ACTING_BLOCKED, isAdminEmail, parseActAsProfileId } from '../lib/admin/access';
import { blockWhileActing, recordAdminAction } from '../lib/admin/acting';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const profileId = '11111111-1111-4111-8111-111111111111';

describe('admin Edit as LO', () => {
  it('accepts only a profile id in the act-as cookie', () => {
    expect(parseActAsProfileId(profileId)).toBe(profileId);
    expect(parseActAsProfileId('not-an-id')).toBeNull();
    expect(parseActAsProfileId(undefined)).toBeNull();
    expect(isAdminEmail('owner@example.com', 'owner@example.com')).toBe(true);
  });

  it('refuses money, plan and publish actions while acting, and leaves normal LOs alone', async () => {
    const acting = { id: 'lo-user', email: 'lo@example.com', actingAdmin: 'owner@example.com', actingProfileId: profileId };
    const blocked = await blockWhileActing(acting, 'credit_pack');
    expect(blocked?.status).toBe(403);
    expect(await blocked?.json()).toEqual({ ok: false, error: ADMIN_ACTING_BLOCKED, adminActing: true });
    expect(await blockWhileActing({ id: 'lo-user', email: 'lo@example.com' }, 'credit_pack')).toBeNull();
    // Audit never throws, even with no database.
    await expect(recordAdminAction(acting, 'draft_save')).resolves.toBeUndefined();
  });

  it('honors the act-as cookie only for an admin session, checked on every request', () => {
    const server = read('lib/supabase/server.ts');
    expect(server).toContain('if (!target || !isAdminEmail(real.user.email)) return real;');
    expect(server).toContain('actingAdmin: real.user.email');
    for (const file of ['app/admin/page.tsx', 'app/api/admin/nmls/route.ts', 'app/api/admin/act-as/route.ts']) {
      expect(read(file), file).toContain('getRealLoSessionUser');
      expect(read(file), file).not.toMatch(/\bgetLoSessionUser\b/);
    }
    const actAs = read('app/api/admin/act-as/route.ts');
    expect(actAs).toContain('isAdminEmail(session.user.email)');
    expect(actAs).toContain('httpOnly: true');
    expect(actAs).toContain("action: 'act_as_start'");
    expect(actAs).toContain("action: 'act_as_stop'");
    expect(actAs).toContain(ADMIN_ACT_AS_COOKIE === 'dett_admin_act_as' ? 'ADMIN_ACT_AS_COOKIE' : 'missing');
  });

  it('blocks every route that moves money or signs for the LO', () => {
    for (const [file, action] of [
      ['app/api/lo/credits/route.ts', 'credit_pack'],
      ['app/api/stripe/checkout/route.ts', 'checkout'],
      ['app/api/lo/subscription/route.ts', 'plan_change'],
      ['app/api/lo/property-pages/route.ts', 'flyer_publish'],
      ['app/api/lo/claim/route.ts', 'claim'],
      ['app/api/lo/publish/route.ts', 'publish'],
    ]) {
      expect(read(file), file).toContain(`blockWhileActing(session.user, '${action}')`);
    }
  });

  it('logs every save made as the LO', () => {
    for (const [file, action] of [
      ['app/api/lo/draft/route.ts', 'draft_save'],
      ['app/api/lo/assets/route.ts', 'asset_upload'],
      ['app/api/lo/assets/route.ts', 'asset_remove'],
      ['app/api/lo/flyers/lookup/route.ts', 'flyer_lookup'],
      ['app/api/lo/flyers/photos/route.ts', 'flyer_photo'],
      ['app/api/lo/flyers/agent/route.ts', 'flyer_agent'],
      ['app/api/lo/publish/route.ts', 'unpublish'],
    ]) {
      expect(read(file), file).toContain(`recordAdminAction(session.user, '${action}')`);
    }
    const sql = read('lib/supabase/lo-admin-audit.sql');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS lo_admin_audit');
    expect(sql).toContain('REVOKE ALL ON TABLE lo_admin_audit FROM PUBLIC, anon, authenticated;');
  });

  it('shows a banner on every LO page while acting', () => {
    expect(read('components/lo/editor/LoFlowFrame.tsx')).toContain('<AdminActingBanner />');
    const banner = read('components/admin/AdminActingBanner.tsx');
    expect(banner).toContain('Admin support mode.');
    expect(banner).toContain('Payments, credits, plan changes and publishing are off.');
    expect(banner).not.toMatch(/[—–]/);
  });
});

describe('admin sign-in landing', () => {
  it('sends an admin from /lo/claim to /admin unless they are editing as an LO', () => {
    const claim = read('app/lo/claim/page.tsx');
    expect(claim).toContain("if (!session.user.actingAdmin && isAdminEmail(session.user.email)) redirect('/admin');");
    expect(claim.indexOf("redirect('/admin')")).toBeLessThan(claim.indexOf(".from('lo_profiles')"));
  });
});
