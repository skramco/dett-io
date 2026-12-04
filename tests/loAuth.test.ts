import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { claimLoSlug, saveLoDraft, type ClaimStore } from '../lib/lo/auth/claim';
import {
  EMAIL_CODE_HOUR_MS,
  EMAIL_CODE_MAX_FAILURES,
  EMAIL_CODE_MAX_SENDS_PER_HOUR,
  EMAIL_CODE_TTL_MS,
  activeCode,
  evaluateSendLimit,
  requestEmailCode,
  verifyEmailCode,
  type EmailCodeDirectory,
  type EmailCodeSend,
} from '../lib/lo/auth/emailCode';
import { loAuthRedirectOrigin } from '../lib/lo/auth/redirectOrigin';
import {
  decideSlugClaim,
  draftPatchFromBody,
  initialDraftPicks,
  suggestSlugAlternatives,
  type LoDraftProfile,
} from '../lib/lo/auth/slugClaim';

const root = path.join(__dirname, '..');

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function send(id: string, sentAt: number, overrides: Partial<EmailCodeSend> = {}): EmailCodeSend {
  return {
    id,
    email: 'lo@example.com',
    sentAt,
    failedAttempts: 0,
    invalidatedAt: null,
    ...overrides,
  };
}

function memoryDirectory(initial: EmailCodeSend[] = []): EmailCodeDirectory & { rows: EmailCodeSend[] } {
  const rows = [...initial];
  return {
    rows,
    async recentSends(email, sinceMs) {
      return rows.filter((row) => row.email === email && row.sentAt >= sinceMs);
    },
    async recordSend(email, sentAt) {
      const row = send(`send-${rows.length + 1}`, sentAt, { email });
      rows.push(row);
      return row;
    },
    async addFailure(id) {
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error('missing send');
      row.failedAttempts += 1;
      return { ...row };
    },
    async markInvalid(id, at) {
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error('missing send');
      row.invalidatedAt = at;
    },
    async deleteOlderThan(beforeMs) {
      for (let index = rows.length - 1; index >= 0; index -= 1) {
        if (rows[index].sentAt < beforeMs) rows.splice(index, 1);
      }
    },
  };
}

const profile: LoDraftProfile = {
  id: '33333333-3333-4333-8333-333333333333',
  slug: 'casey-demo',
  full_name: null,
  photo_url: null,
  title: 'Loan Officer',
  logo_url: null,
  tagline: null,
  individual_nmls_id: null,
  company_legal_name: null,
  company_dba: null,
  company_nmls_id: null,
  address: null,
  phone: null,
  email: 'lo@example.com',
  preapproval_url: null,
  primary_color: null,
  licensed_states: [],
  state_disclosures: {},
  state_license_info: {},
  equal_housing_variant: 'opportunity',
  nmls_manually_verified: false,
  published: false,
  billing_exempt: false,
  subscription_status: null,
  company_attested_at: null,
  company_attestation_text: null,
  free_calculator_slug: 'affordability',
  free_plan_chosen: false,
  temporary_authority_states: [],
  nmls_verified_id: null,
  nmls_check_result: null,
  nmls_checked_at: null,
  company_domain: null,
  nmls_verified_states: [],
  nmls_states_checked_at: null,
  ny_dfs_lo_confirmed_at: null,
  ny_dfs_website_confirmed_at: null,
};

function memoryClaimStore(options: {
  owned?: LoDraftProfile | null;
  taken?: string[];
} = {}): ClaimStore & { created: unknown[]; patches: unknown[] } {
  let owned = options.owned ?? null;
  const taken = new Set(options.taken ?? []);
  const created: unknown[] = [];
  const patches: unknown[] = [];
  return {
    created,
    patches,
    async ownedProfile() {
      return owned;
    },
    async slugTaken(slugs) {
      return new Set(slugs.filter((slug) => taken.has(slug)));
    },
    async createProfile(input) {
      created.push(input);
      if (owned) return { ok: false, conflict: 'owner' };
      if (taken.has(input.slug)) return { ok: false, conflict: 'slug' };
      owned = { ...profile, slug: input.slug, email: input.email };
      taken.add(input.slug);
      return { ok: true, profile: owned };
    },
    async ensureAffordabilityPick() {},
    async updateProfile(_profileId, _userId, patch) {
      patches.push(patch);
      if (!owned) return null;
      owned = { ...owned, ...patch };
      return owned;
    },
    async loadPicks() {
      return [{ calculator_slug: 'affordability', sort_order: 0 }];
    },
    async replacePicks() {},
    async calculatorAllowance() {
      return { enforce: false, maxPicks: 16 };
    },
    async setPublished(_profileId, _userId, published, attestation) {
      if (!owned) return null;
      owned = attestation
        ? {
            ...owned,
            published,
            company_attested_at: attestation.company_attested_at,
            company_attestation_text: attestation.company_attestation_text,
          }
        : { ...owned, published };
      return owned;
    },
    async clearCompanyAttestation() {
      if (!owned) return null;
      owned = { ...owned, published: false, company_attested_at: null, company_attestation_text: null };
      return owned;
    },
  };
}

describe('email code limits', () => {
  const email = 'lo@example.com';

  it('sends a 6-digit code and hides whether the address already exists', async () => {
    const directory = memoryDirectory();
    const mailed: string[] = [];
    let issuedFor = '';
    const deps = {
      directory,
      issuer: {
        async issue(value: string) {
          issuedFor = value;
          return { ok: true as const, code: '042013' };
        },
        async burn() {},
      },
      mailer: {
        async send(_value: string, code: string) {
          mailed.push(code);
          return true;
        },
      },
    };

    const first = await requestEmailCode(' LO@Example.com ', deps, 1_000);
    expect(issuedFor).toBe(email);
    expect(mailed).toEqual(['042013']);
    const secondAccount = await requestEmailCode('new.person@example.com', {
      ...deps,
      directory: memoryDirectory(),
      issuer: {
        async issue() {
          return { ok: true as const, code: '042013' };
        },
        async burn() {},
      },
      mailer: {
        async send() {
          return true;
        },
      },
    }, 1_000);

    expect(first.status).toBe(200);
    expect(first.body).toEqual({ ok: true, delivered: true, retryAfterSeconds: 60 });
    expect(secondAccount.body).toEqual(first.body);
    expect(JSON.stringify(first.body)).not.toContain('042013');
    expect(JSON.stringify(first.body)).not.toMatch(/exist|registered|user/i);
    expect(issuedFor).toBe(email);
    expect(mailed).toEqual(['042013']);
  });

  it('waits 60 seconds and stops after 5 sends in an hour', async () => {
    const directory = memoryDirectory();
    let issues = 0;
    const deps = {
      directory,
      issuer: {
        async issue() {
          issues += 1;
          return { ok: true as const, code: '111111' };
        },
        async burn() {},
      },
      mailer: {
        async send() {
          return true;
        },
      },
    };

    await requestEmailCode(email, deps, 0);
    const cooled = await requestEmailCode(email, deps, 30_000);
    expect(cooled.body).toMatchObject({ ok: true, delivered: false });
    expect(issues).toBe(1);

    for (let index = 1; index < EMAIL_CODE_MAX_SENDS_PER_HOUR; index += 1) {
      const result = await requestEmailCode(email, deps, index * 70_000);
      expect(result.body).toMatchObject({ delivered: true });
    }
    expect(issues).toBe(EMAIL_CODE_MAX_SENDS_PER_HOUR);

    const blocked = await requestEmailCode(email, deps, 70_000 * EMAIL_CODE_MAX_SENDS_PER_HOUR);
    expect(blocked.status).toBe(200);
    expect(blocked.body).toMatchObject({ ok: true, delivered: false });
    expect(issues).toBe(EMAIL_CODE_MAX_SENDS_PER_HOUR);
    expect(evaluateSendLimit(directory.rows, 70_000 * 5).ok).toBe(false);
  });

  it('expires a code after 10 minutes and invalidates it after 5 failures', async () => {
    const directory = memoryDirectory([send('one', 0)]);
    const burned: string[] = [];
    let checks = 0;
    const deps = {
      directory,
      issuer: {
        async issue() {
          return { ok: false as const };
        },
        async burn(value: string) {
          burned.push(value);
        },
      },
      verifier: {
        async verify() {
          checks += 1;
          return 'invalid' as const;
        },
      },
    };

    const expired = await verifyEmailCode(email, '000000', deps, EMAIL_CODE_TTL_MS);
    expect(expired.status).toBe(400);
    expect(expired.body).toEqual({ ok: false, error: 'That code is not valid. Request a new one.' });
    expect(checks).toBe(0);
    expect(burned).toEqual([email]);
    expect(activeCode(directory.rows, EMAIL_CODE_TTL_MS)).toBeNull();

    directory.rows[0] = send('two', EMAIL_CODE_TTL_MS);
    for (let attempt = 0; attempt < EMAIL_CODE_MAX_FAILURES; attempt += 1) {
      const result = await verifyEmailCode(email, '999999', deps, EMAIL_CODE_TTL_MS + 1_000);
      expect(result.status).toBe(400);
    }
    expect(checks).toBe(EMAIL_CODE_MAX_FAILURES);
    const afterLock = await verifyEmailCode(email, '042013', deps, EMAIL_CODE_TTL_MS + 2_000);
    expect(afterLock.status).toBe(400);
    expect(checks).toBe(EMAIL_CODE_MAX_FAILURES);
    expect(directory.rows.find((row) => row.id === 'two')?.invalidatedAt).not.toBeNull();
  });

  it('accepts the current code and rejects a code for an unknown send', async () => {
    const directory = memoryDirectory([send('live', 5_000)]);
    let burned = 0;
    const ok = await verifyEmailCode(
      email,
      '123456',
      {
        directory,
        issuer: {
          async issue() {
            return { ok: false };
          },
          async burn() {
            burned += 1;
          },
        },
        verifier: {
          async verify() {
            return 'valid';
          },
        },
      },
      6_000,
    );
    expect(ok).toEqual({ status: 200, body: { ok: true } });
    expect(burned).toBe(0);
    expect(activeCode(directory.rows, 6_000)).toBeNull();

    const missing = await verifyEmailCode(email, '123456', {
      directory: memoryDirectory(),
      issuer: {
        async issue() {
          return { ok: false };
        },
        async burn() {
          burned += 1;
        },
      },
      verifier: {
        async verify() {
          return 'valid';
        },
      },
    }, 6_000);
    expect(missing.status).toBe(400);
    expect(burned).toBe(0);
  });

  it('keeps codes inside the hour window used by the limiter', () => {
    const now = EMAIL_CODE_HOUR_MS;
    const recent = [send('a', now - EMAIL_CODE_HOUR_MS + 1)];
    expect(evaluateSendLimit(recent, now).ok).toBe(true);
    expect(activeCode([send('old', now - EMAIL_CODE_TTL_MS)], now)).toBeNull();
    expect(activeCode([send('fresh', now - EMAIL_CODE_TTL_MS + 1)], now)?.id).toBe('fresh');
  });
});

describe('slug claim and draft save', () => {
  it('rejects a taken slug and suggests free alternatives', () => {
    const taken = new Set(['casey', 'casey-lo', 'casey-home']);
    expect(decideSlugClaim({ slug: 'Casey', alreadyOwns: false, taken: true, takenSlugs: taken })).toEqual({
      type: 'invalid',
    });
    expect(decideSlugClaim({ slug: 'casey', alreadyOwns: false, taken: true, takenSlugs: taken })).toEqual({
      type: 'taken',
      suggestions: ['casey-page', 'casey-2', 'casey-3'],
    });
    expect(suggestSlugAlternatives('jordan-hale-draft', new Set(['jordan-hale-draft']))).not.toContain(
      'jordan-hale-draft',
    );
    expect(decideSlugClaim({ slug: 'casey-demo', alreadyOwns: true, taken: false, takenSlugs: new Set() })).toEqual({
      type: 'resume',
    });
  });

  it('resumes an owned draft and will not create a second profile', async () => {
    const store = memoryClaimStore({ owned: profile, taken: ['casey-rivera', 'jordan-hale-draft'] });
    const result = await claimLoSlug({ id: 'user-1', email: 'lo@example.com' }, 'another-slug', store);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, created: false, profile: { slug: 'casey-demo' } });
    expect(store.created).toEqual([]);
    expect(initialDraftPicks()).toEqual([{ calculator_slug: 'affordability', sort_order: 0 }]);
  });

  it('creates one unpublished draft and reports a slug conflict', async () => {
    const store = memoryClaimStore({ taken: ['casey-rivera', 'jordan-hale-draft', 'casey-rivera-lo'] });
    const created = await claimLoSlug({ id: 'user-1', email: 'LO@Example.com' }, 'Casey-Demo', store);
    expect(created.body).toMatchObject({
      ok: true,
      created: true,
      profile: { slug: 'casey-demo', equal_housing_variant: 'opportunity', email: 'lo@example.com' },
    });
    expect(store.created).toEqual([{ userId: 'user-1', slug: 'casey-demo', email: 'lo@example.com' }]);

    const taken = await claimLoSlug({ id: 'user-2', email: 'other@example.com' }, 'casey-rivera', memoryClaimStore({
      taken: ['casey-rivera', 'jordan-hale-draft'],
    }));
    expect(taken.status).toBe(409);
    if (taken.body.ok) throw new Error('expected a conflict');
    expect(taken.body.reason).toBe('taken');
    expect(taken.body.suggestions).not.toContain('casey-rivera');
    expect(taken.body.suggestions).not.toContain('jordan-hale-draft');
  });

  it('saves draft fields and drops nmls_manually_verified', async () => {
    const store = memoryClaimStore({ owned: profile });
    const saved = await saveLoDraft(
      'user-1',
      {
        full_name: 'Casey Demo',
        tagline: 'Sample page.',
        phone: '512-555-0100',
        email: 'casey@example.com',
        company_legal_name: 'Fictional Harbor Mortgage LLC',
        company_dba: '',
        equal_housing_variant: 'lender',
        nmls_manually_verified: true,
        published: true,
        owner_user_id: 'someone-else',
        slug: 'stolen-slug',
      },
      store,
    );
    expect(saved.status).toBe(200);
    expect(store.patches).toEqual([
      {
        full_name: 'Casey Demo',
        tagline: 'Sample page.',
        phone: '512-555-0100',
        email: 'casey@example.com',
        company_legal_name: 'Fictional Harbor Mortgage LLC',
        company_dba: null,
        equal_housing_variant: 'lender',
        // Always regenerated from the state rules on save. No states, so no lines.
        state_disclosures: {},
      },
    ]);
    expect(JSON.stringify(store.patches)).not.toContain('nmls_manually_verified');
    expect(JSON.stringify(store.patches)).not.toContain('published');
    expect(JSON.stringify(store.patches)).not.toContain('company_attested_at');
    expect(JSON.stringify(store.patches)).not.toContain('company_attestation_text');
    expect(draftPatchFromBody({ equal_housing_variant: 'yes' }).ok).toBe(false);
    const missing = await saveLoDraft('user-2', { full_name: 'No page' }, memoryClaimStore());
    expect(missing.status).toBe(404);

    // Free plan: stored picks are left alone and the free pick is saved instead.
    const free = memoryClaimStore({ owned: profile });
    let freeAllowanceCalls = 0;
    free.calculatorAllowance = async () => {
      freeAllowanceCalls += 1;
      return { enforce: true, maxPicks: 4 };
    };
    const freeSave = await saveLoDraft(
      'user-1',
      { calculators: ['affordability', 'refinance', 'mortgage-cost', 'down-payment', 'rent-vs-buy'], free_calculator_slug: 'refinance' },
      free,
    );
    expect(freeSave.status).toBe(200);
    expect(freeAllowanceCalls).toBe(0);
    expect(free.patches).toEqual([{ free_calculator_slug: 'refinance', state_disclosures: {} }]);
    expect(draftPatchFromBody({ free_calculator_slug: 'not-a-calculator' }).ok).toBe(false);

    const limited = memoryClaimStore({ owned: { ...profile, subscription_status: 'active' } });
    limited.calculatorAllowance = async () => ({ enforce: true, maxPicks: 4 });
    const tooMany = await saveLoDraft(
      'user-1',
      { calculators: ['affordability', 'refinance', 'mortgage-cost', 'down-payment', 'rent-vs-buy'] },
      limited,
    );
    expect(tooMany.status).toBe(400);
  });
});

describe('loan officer auth wiring', () => {
  it('sends Supabase codes through Resend and does not offer a password', () => {
    const deps = read('lib/lo/auth/emailCodeDeps.ts');
    const sendRoute = read('app/api/lo/auth/email-code/route.ts');
    const verifyRoute = read('app/api/lo/auth/email-code/verify/route.ts');
    const form = read('components/lo/LoSignInForm.tsx');
    const callback = read('app/lo/auth/callback/route.ts');
    const claimStore = read('lib/lo/auth/claimStore.ts');
    const readme = read('README.md');

    expect(deps).toContain("type: 'magiclink'");
    expect(deps).toContain('generateLink');
    expect(deps).toContain('RESEND_API_KEY');
    expect(deps).toContain('Dett <noreply@dett.io>');
    expect(deps).toContain("type: 'email'");
    expect(deps).toContain('verifyOtp');
    expect(sendRoute).not.toContain('signInWithPassword');
    expect(verifyRoute).not.toContain('signInWithPassword');
    expect(form).toContain('Continue with Google');
    expect(form).toContain("provider: 'google'");
    expect(form).toContain('signInWithOAuth');
    expect(form).not.toContain('type="password"');
    expect(form).not.toContain('signInWithPassword');
    expect(callback).toContain('/lo/claim');
    expect(callback).not.toContain('searchParams.get(\'next\')');
    expect(claimStore).not.toContain('nmls_manually_verified');
    expect(readme).toContain('Authentication → Sign In / Providers → Google');
    expect(readme).toContain('https://<project-ref>.supabase.co/auth/v1/callback');
    expect(readme).toContain('https://dett.io/lo/auth/callback');
    expect(readme).toContain('http://localhost:3000/lo/auth/callback');
    expect(readme).toContain('https://*.netlify.app/lo/auth/callback');
    expect(readme).not.toMatch(/GOCSPX-|client_secret\s*[:=]\s*['\"][^'\"\s]+/);
  });

  it('keeps auth redirects on dett, Netlify previews, and localhost', () => {
    expect(loAuthRedirectOrigin(new Request('https://dett.io/lo/auth/callback?code=1'))).toBe('https://dett.io');
    expect(loAuthRedirectOrigin(new Request('http://localhost:3000/lo/auth/callback'))).toBe(
      'http://localhost:3000',
    );
    expect(
      loAuthRedirectOrigin(
        new Request('http://internal/lo/auth/callback', {
          headers: { 'x-forwarded-host': 'deploy-preview-12.netlify.app', 'x-forwarded-proto': 'https' },
        }),
      ),
    ).toBe('https://deploy-preview-12.netlify.app');
    expect(
      loAuthRedirectOrigin(
        new Request('http://internal/lo/auth/callback', {
          headers: { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https' },
        }),
      ),
    ).toBe('https://dett.io');
  });

  it('mirrors the owner policies in the pasteable SQL file', () => {
    const schema = read('lib/supabase/schema.sql');
    const paste = read('lib/supabase/lo-owner-auth.sql');
    for (const line of [
      'CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_owner_user_id_key',
      'Owners update own lo profiles',
      'NEW.nmls_manually_verified := FALSE',
      'GRANT SELECT ON TABLE lo_profiles TO anon;',
      'CREATE TABLE IF NOT EXISTS lo_auth_email_sends',
    ]) {
      expect(schema).toContain(line);
      expect(paste).toContain(line);
    }
    expect(paste).not.toContain('CREATE OR REPLACE FUNCTION lo_profile_is_publishable');
    expect(paste).not.toMatch(/FOR DELETE/);
    expect(read('lib/supabase/seed-lo-profiles.sql')).toContain("'casey-rivera'");
    expect(read('lib/supabase/seed-lo-profiles.sql')).toContain("'jordan-hale-draft'");
  });
});
