import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EMBED_CALCULATOR_SLUGS } from '../lib/embed/catalog';
import { COMPANY_APPROVAL_ATTESTATION } from '../lib/lo/attestation';
import {
  AFFORDABILITY_CALCULATOR_SLUG,
  EQUAL_HOUSING_VARIANTS,
  isCatalogCalculatorSlug,
  isLoProfilePublishable,
  isLoProfileReadyToPublish,
  picksIncludeAffordabilityFirst,
  type LoCalculatorPick,
  type LoProfilePublishFields,
} from '../lib/lo/profile';

const schemaPath = path.join(__dirname, '../lib/supabase/schema.sql');
const seedPath = path.join(__dirname, '../lib/supabase/seed-lo-profiles.sql');

function completeProfile(overrides: Partial<LoProfilePublishFields> = {}): LoProfilePublishFields {
  return {
    nmls_manually_verified: true,
    published: true,
    billing_exempt: false,
    subscription_status: 'active',
    full_name: 'Casey Rivera',
    individual_nmls_id: '0000001',
    company_legal_name: 'Fictional Harbor Mortgage LLC',
    company_nmls_id: '0000002',
    address: '100 Sample Street, Suite 200, Austin, TX 78701',
    phone: '512-555-0199',
    licensed_states: ['TX', 'CO'],
    state_disclosures: {
      TX: 'Sample Texas licensing line. Not a real license.',
      CO: 'Sample Colorado licensing line. Not a real license.',
    },
    company_attested_at: '2026-11-30T00:00:00.000Z',
    company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
    company_domain: 'example.com',
    nmls_verified_states: ['TX', 'CO'],
    ny_dfs_website_confirmed_at: null,
    ...overrides,
  };
}

const publicPicks: LoCalculatorPick[] = [
  { calculator_slug: 'affordability', sort_order: 0 },
  { calculator_slug: 'mortgage-cost', sort_order: 1 },
  { calculator_slug: 'rent-vs-buy', sort_order: 2 },
  { calculator_slug: 'refinance', sort_order: 3 },
  { calculator_slug: 'dti', sort_order: 4 },
  { calculator_slug: 'closing-costs', sort_order: 5 },
  { calculator_slug: 'fha', sort_order: 6 },
  { calculator_slug: 'va', sort_order: 7 },
];

describe('LO profile publish rule', () => {
  it('publishes a verified profile with disclosures and Affordability first', () => {
    expect(isLoProfilePublishable(completeProfile(), publicPicks)).toBe(true);
  });

  it('publishes free pages once a calculator is chosen, keeps ended plans private, and keeps seeded samples public', () => {
    const free = { subscription_status: null, free_calculator_slug: 'refinance' };
    expect(isLoProfilePublishable(completeProfile(free), publicPicks)).toBe(true);
    // The free plan has no default calculator.
    expect(isLoProfilePublishable(completeProfile({ subscription_status: null, free_calculator_slug: null }), publicPicks)).toBe(false);
    for (const status of ['past_due', 'canceled', 'unpaid', 'trialing'] as const) {
      expect(isLoProfilePublishable(completeProfile({ subscription_status: status }), publicPicks)).toBe(false);
      expect(
        isLoProfilePublishable(
          completeProfile({ subscription_status: status, free_plan_chosen: true, free_calculator_slug: 'refinance' }),
          publicPicks,
        ),
      ).toBe(true);
    }
    expect(
      isLoProfileReadyToPublish(
        completeProfile({ subscription_status: 'canceled', free_plan_chosen: true, free_calculator_slug: 'va' }),
        publicPicks,
      ),
    ).toBe(true);
    // Free pages still need NMLS verification.
    expect(
      isLoProfilePublishable(
        completeProfile({ subscription_status: null, nmls_manually_verified: false, nmls_verified_id: null }),
        publicPicks,
      ),
    ).toBe(false);
    expect(
      isLoProfilePublishable(
        completeProfile({ subscription_status: null, free_calculator_slug: 'va', nmls_manually_verified: false, nmls_verified_id: '0000001' }),
        publicPicks,
      ),
    ).toBe(true);
    // A verified id that no longer matches the profile's NMLS ID does not count.
    expect(
      isLoProfilePublishable(
        completeProfile({ subscription_status: null, nmls_manually_verified: false, nmls_verified_id: '0000009' }),
        publicPicks,
      ),
    ).toBe(false);
    expect(
      isLoProfilePublishable(
        completeProfile({ billing_exempt: true, subscription_status: null }),
        publicPicks,
      ),
    ).toBe(true);
    expect(
      isLoProfilePublishable(
        completeProfile({ billing_exempt: true, subscription_status: null, published: false }),
        publicPicks,
      ),
    ).toBe(false);
  });

  it('hides unverified, unpublished, blank, and incomplete disclosure rows', () => {
    expect(isLoProfilePublishable(completeProfile({ nmls_manually_verified: false }), publicPicks)).toBe(
      false,
    );
    expect(isLoProfilePublishable(completeProfile({ published: false }), publicPicks)).toBe(false);
    expect(isLoProfileReadyToPublish(completeProfile({ published: false }), publicPicks)).toBe(true);
    expect(isLoProfileReadyToPublish(completeProfile({ nmls_manually_verified: false }), publicPicks)).toBe(
      false,
    );
    expect(isLoProfilePublishable(completeProfile({ full_name: '  ' }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ phone: null }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ individual_nmls_id: '' }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ company_legal_name: null }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ company_nmls_id: null }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ company_attested_at: null }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ company_attestation_text: 'forged' }), publicPicks)).toBe(
      false,
    );
    expect(isLoProfileReadyToPublish(completeProfile({ company_attested_at: null }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ address: '' }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ licensed_states: [] }), publicPicks)).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ licensed_states: ['TX'] }), publicPicks)).toBe(true);
    expect(
      isLoProfilePublishable(
        completeProfile({
          licensed_states: ['TX', 'CA'],
          state_disclosures: { TX: 'Sample Texas line.' },
        }),
        publicPicks,
      ),
    ).toBe(false);
    expect(
      isLoProfilePublishable(
        completeProfile({
          state_disclosures: { TX: '   ', CO: 'Sample Colorado line.' },
        }),
        publicPicks,
      ),
    ).toBe(false);
    expect(
      isLoProfilePublishable(
        completeProfile({
          state_disclosures: { TX: 'Sample Texas line.', CO: 12 },
        }),
        publicPicks,
      ),
    ).toBe(false);
    expect(isLoProfilePublishable(completeProfile({ licensed_states: ['tx', 'CO'] }), publicPicks)).toBe(
      false,
    );
    expect(
      isLoProfilePublishable(completeProfile({ licensed_states: ['TX', 'TX'] }), publicPicks),
    ).toBe(false);
    expect(
      isLoProfilePublishable(
        completeProfile({
          state_disclosures: {
            TX: 'Sample Texas licensing line. Not a real license.',
            CO: 'Sample Colorado licensing line. Not a real license.',
            NY: 'Extra line for a state that is not licensed.',
          },
        }),
        publicPicks,
      ),
    ).toBe(true);
  });

  it('requires Affordability at sort_order 0 and catalog slugs only', () => {
    expect(AFFORDABILITY_CALCULATOR_SLUG).toBe('affordability');
    expect(picksIncludeAffordabilityFirst(publicPicks)).toBe(true);
    expect(picksIncludeAffordabilityFirst([])).toBe(false);
    expect(
      picksIncludeAffordabilityFirst([
        { calculator_slug: 'mortgage-cost', sort_order: 0 },
        { calculator_slug: 'affordability', sort_order: 1 },
      ]),
    ).toBe(false);
    expect(
      picksIncludeAffordabilityFirst([{ calculator_slug: 'not-a-calculator', sort_order: 0 }]),
    ).toBe(false);
    expect(isLoProfilePublishable(completeProfile(), [])).toBe(false);
    expect(isCatalogCalculatorSlug('affordability')).toBe(true);
    expect(isCatalogCalculatorSlug('extra-payment')).toBe(false);
    expect(EMBED_CALCULATOR_SLUGS).toHaveLength(16);
    expect(EQUAL_HOUSING_VARIANTS).toEqual(['opportunity', 'lender']);
  });
});

describe('LO profile schema and seed', () => {
  const schema = readFileSync(schemaPath, 'utf8');
  const loStart = schema.indexOf('CREATE TABLE IF NOT EXISTS lo_profiles');
  const eventsStart = schema.indexOf('CREATE TABLE IF NOT EXISTS calculator_events');
  const loSection = schema.slice(loStart, eventsStart === -1 ? undefined : eventsStart);
  const seed = readFileSync(seedPath, 'utf8');

  it('defines both tables, the updated_at trigger, and owner RLS', () => {
    expect(loSection).toContain('CREATE TABLE IF NOT EXISTS lo_profiles');
    expect(loSection).toContain('CREATE TABLE IF NOT EXISTS lo_profile_calculators');
    expect(loSection).toContain('CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_owner_user_id_key');
    expect(loSection).not.toContain('CREATE INDEX IF NOT EXISTS lo_profiles_owner_user_id_idx');
    expect(loSection).toContain('update_lo_profiles_updated_at');
    expect(loSection).toContain('EXECUTE FUNCTION update_updated_at_column()');
    expect(loSection).toContain('ALTER TABLE lo_profiles ENABLE ROW LEVEL SECURITY');
    expect(loSection).toContain('ALTER TABLE lo_profile_calculators ENABLE ROW LEVEL SECURITY');
    expect(loSection).toContain('FOR SELECT');
    expect(loSection).toContain('FOR INSERT');
    expect(loSection).toContain('FOR UPDATE');
    expect(loSection).toContain('Owners delete own lo profile calculators');
    expect(loSection).toContain('FOR DELETE');
    expect(loSection).toContain('Affordability stays on the page');
    expect(loSection).not.toMatch(/ON lo_profiles[\s\S]{0,120}FOR DELETE/);
    expect(loSection).toContain('TO anon');
    expect(loSection).toContain('GRANT SELECT ON TABLE lo_profiles TO anon;');
    expect(loSection).toContain('GRANT SELECT, INSERT, UPDATE ON TABLE lo_profiles TO authenticated;');
    expect(loSection).toContain('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE lo_profile_calculators TO authenticated;');
    expect(loSection).not.toContain('GRANT SELECT ON TABLE lo_profiles TO anon, authenticated');
    expect(loSection).not.toMatch(/GRANT DELETE ON TABLE lo_profiles/);
    expect(loSection).toContain('lo_profile_is_publishable');
    expect(loSection).toContain('NEW.nmls_manually_verified := FALSE');
    expect(loSection).toContain('NEW.nmls_manually_verified := OLD.nmls_manually_verified');
    expect(loSection).toContain('NEW.published := FALSE');
    expect(loSection).toContain('NEW.company_attested_at := NULL');
    expect(loSection).toContain('NEW.company_attested_at := OLD.company_attested_at');
    expect(loSection).toContain('NEW.company_attestation_text := OLD.company_attestation_text');
    expect(loSection).toContain('ADD COLUMN IF NOT EXISTS company_attested_at TIMESTAMP WITH TIME ZONE');
    expect(loSection).toContain('This page is not ready to publish');
    expect(loSection).toContain('ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE');
    expect(loSection).toContain('NEW.owner_user_id := auth.uid()');
    expect(loSection).toContain('CREATE TABLE IF NOT EXISTS lo_auth_email_sends');
    expect(loSection).toMatch(/step 2/i);

    const sendTable = loSection.slice(
      loSection.indexOf('CREATE TABLE IF NOT EXISTS lo_auth_email_sends'),
      loSection.indexOf('CREATE INDEX IF NOT EXISTS lo_auth_email_sends_email_sent_at_idx'),
    );
    expect(sendTable).not.toMatch(/otp|token|code/i);
    expect(loSection).toContain('REVOKE ALL ON TABLE lo_auth_email_sends FROM PUBLIC, anon, authenticated');
  });

  it('locks Affordability first and limits slugs to the embed catalog', () => {
    expect(loSection).toContain("calculator_slug = 'affordability' AND sort_order = 0");
    expect(loSection).toContain('isCatalogCalculatorSlug()');
    const check = loSection.match(
      /CONSTRAINT lo_profile_calculators_known_slug CHECK \(\s*calculator_slug IN \(([^)]+)\)/,
    );
    if (!check) throw new Error('missing catalog slug check');
    const slugs = [...check[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
    expect(slugs).toEqual([...EMBED_CALCULATOR_SLUGS]);

    const publishFn = loSection.slice(
      loSection.indexOf('CREATE OR REPLACE FUNCTION lo_profile_fields_ready'),
      loSection.indexOf('ALTER TABLE lo_profiles ENABLE ROW LEVEL SECURITY'),
    );
    expect(publishFn).toContain('p.published IS TRUE');
    expect(publishFn).toContain('p.billing_exempt IS TRUE');
    expect(publishFn).toContain("p.subscription_status = 'active'");
    expect(publishFn).toContain('nmls_manually_verified');
    expect(publishFn).toContain('full_name');
    expect(publishFn).toContain('individual_nmls_id');
    expect(publishFn).toContain('company_legal_name');
    expect(publishFn).toContain('company_nmls_id');
    expect(publishFn).toContain('address');
    expect(publishFn).toContain('phone');
    expect(publishFn).toContain('licensed_states');
    expect(publishFn).toContain('state_disclosures');
    expect(publishFn).toContain("'affordability'");
    expect(publishFn).not.toContain('company_dba');
    expect(publishFn).not.toContain('email');
    expect(publishFn).not.toContain('preapproval_url');
  });

  it('seeds one public profile and one hidden profile', () => {
    expect(seed).toMatch(/step 2/i);
    expect(seed).toContain("'casey-rivera'");
    expect(seed).toContain("'jordan-hale-draft'");
    expect(seed).toContain('TRUE');
    expect(seed).toContain('FALSE');
    expect(seed).toMatch(/'opportunity',\s*TRUE,\s*TRUE/);
    expect(seed).toMatch(/'opportunity',\s*TRUE,\s*TRUE,\s*TRUE/);
    expect(seed).toMatch(/'lender',\s*FALSE,\s*FALSE/);
    expect(seed).toMatch(/'lender',\s*FALSE,\s*FALSE,\s*TRUE/);
    expect(seed).toContain('billing_exempt');
    expect(seed).toContain('SET billing_exempt = TRUE');

    const picks = [...seed.matchAll(/\('([^']+)', '([^']+)', (\d+)\)/g)].map((match) => ({
      slug: match[1],
      calculator_slug: match[2],
      sort_order: Number(match[3]),
    }));
    const publicSeedPicks = picks.filter((pick) => pick.slug === 'casey-rivera');
    const hiddenSeedPicks = picks.filter((pick) => pick.slug === 'jordan-hale-draft');

    expect(publicSeedPicks.length).toBeGreaterThanOrEqual(8);
    expect(publicSeedPicks[0]).toEqual({
      slug: 'casey-rivera',
      calculator_slug: 'affordability',
      sort_order: 0,
    });
    expect(publicSeedPicks.every((pick) => EMBED_CALCULATOR_SLUGS.includes(pick.calculator_slug))).toBe(
      true,
    );
    expect(hiddenSeedPicks.some((pick) => pick.calculator_slug === 'affordability')).toBe(true);
  });
});
