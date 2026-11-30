import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DETT_PRIMARY } from '../lib/theme/createDettTheme';
import { calculatorChromeMode } from '../lib/lo/loPageContext';
import {
  companyLabel,
  licensedStateLabel,
  nmlsIndividualUrl,
  toPublicLoProfile,
  type LoProfileRow,
} from '../lib/lo/publicProfile';
import type { LoCalculatorPick } from '../lib/lo/profile';

const root = path.join(__dirname, '..');

const publicPicks: LoCalculatorPick[] = [
  { calculator_slug: 'affordability', sort_order: 0 },
  { calculator_slug: 'mortgage-cost', sort_order: 1 },
  { calculator_slug: 'rent-vs-buy', sort_order: 2 },
  { calculator_slug: 'refinance', sort_order: 3 },
];

function casey(overrides: Partial<LoProfileRow> = {}): LoProfileRow {
  return {
    slug: 'casey-rivera',
    nmls_manually_verified: true,
    full_name: 'Casey Rivera',
    photo_url: null,
    tagline: 'Sample loan officer page. Not a real originator.',
    individual_nmls_id: '0000001',
    company_legal_name: 'Fictional Harbor Mortgage LLC',
    company_dba: 'Harbor Home Loans',
    company_nmls_id: '0000002',
    address: '100 Sample Street, Suite 200, Austin, TX 78701',
    phone: '512-555-0199',
    email: 'casey.rivera@example.com',
    preapproval_url: 'https://example.com/preapproval/casey-rivera',
    primary_color: '#196bc0',
    licensed_states: ['TX', 'CO'],
    state_disclosures: {
      TX: 'Sample Texas licensing line. Not a real license.',
      CO: 'Sample Colorado licensing line. Not a real license.',
    },
    ...overrides,
  };
}

describe('public loan officer profile', () => {
  it('maps the seeded public profile, including a missing photo', () => {
    const profile = toPublicLoProfile(casey(), publicPicks);
    expect(profile).not.toBeNull();
    if (!profile) return;

    expect(profile.fullName).toBe('Casey Rivera');
    expect(profile.photoUrl).toBeNull();
    expect(profile.initials).toBe('CR');
    expect(profile.companyLabel).toBe('Fictional Harbor Mortgage LLC (DBA Harbor Home Loans)');
    expect(profile.individualNmlsId).toBe('0000001');
    expect(profile.nmlsUrl).toBe(nmlsIndividualUrl('0000001'));
    expect(profile.nmlsUrl).toBe(
      'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/0000001',
    );
    expect(profile.licensedStates).toEqual(['TX', 'CO']);
    expect(profile.licensedStatesLabel).toBe('Licensed in Texas and Colorado');
    expect(profile.licensedStatesLabel).not.toContain('California');
    expect(profile.tagline).toBe('Sample loan officer page. Not a real originator.');
    expect(profile.telHref).toBe('tel:5125550199');
    expect(profile.mailtoHref).toBe('mailto:casey.rivera@example.com');
    expect(profile.preapprovalUrl).toBe('https://example.com/preapproval/casey-rivera');
    expect(profile.primaryColor).toBe('#196bc0');
    expect(profile.picks[0]).toEqual({ calculator_slug: 'affordability', sort_order: 0 });
  });

  it('hides the pre-approval link and the DBA when they are absent', () => {
    const profile = toPublicLoProfile(
      casey({ company_dba: null, preapproval_url: null, email: null }),
      publicPicks,
    );
    expect(profile?.companyDba).toBeNull();
    expect(profile?.companyLabel).toBe('Fictional Harbor Mortgage LLC');
    expect(profile?.preapprovalUrl).toBeNull();
    expect(profile?.mailtoHref).toBeNull();
    expect(companyLabel('Fictional Cedar Lending LLC', null)).toBe('Fictional Cedar Lending LLC');
  });

  it('drops unsafe photo and application URLs', () => {
    const profile = toPublicLoProfile(
      casey({
        photo_url: 'javascript:alert(1)',
        preapproval_url: 'javascript:alert(1)',
      }),
      publicPicks,
    );
    expect(profile?.photoUrl).toBeNull();
    expect(profile?.preapprovalUrl).toBeNull();
  });

  it('keeps a light brand color and falls back when the color is missing', () => {
    expect(toPublicLoProfile(casey({ primary_color: '#F2B705' }), publicPicks)?.primaryColor).toBe('#F2B705');
    expect(toPublicLoProfile(casey({ primary_color: null }), publicPicks)?.primaryColor).toBe(DETT_PRIMARY);
    expect(toPublicLoProfile(casey({ primary_color: 'gold' }), publicPicks)?.primaryColor).toBe(DETT_PRIMARY);
  });

  it('returns null for unknown, unverified, and incomplete profiles', () => {
    expect(toPublicLoProfile(null, publicPicks)).toBeNull();
    expect(toPublicLoProfile(casey({ slug: 'Not A Slug' }), publicPicks)).toBeNull();
    expect(toPublicLoProfile(casey({ nmls_manually_verified: false }), publicPicks)).toBeNull();
    expect(toPublicLoProfile(casey({ phone: null, slug: 'jordan-hale-draft' }), publicPicks)).toBeNull();
    expect(
      toPublicLoProfile(
        casey({
          slug: 'jordan-hale-draft',
          nmls_manually_verified: false,
          phone: null,
          licensed_states: ['TX', 'CA'],
          state_disclosures: { TX: 'Sample Texas line.' },
        }),
        publicPicks,
      ),
    ).toBeNull();
    expect(toPublicLoProfile(casey(), [])).toBeNull();
  });

  it('labels only the states on the profile', () => {
    expect(licensedStateLabel(['TX'])).toBe('Licensed in Texas');
    expect(licensedStateLabel(['TX', 'CO'])).toBe('Licensed in Texas and Colorado');
    expect(licensedStateLabel(['TX', 'CO', 'WA'])).toBe('Licensed in Texas, Colorado, and Washington');
  });
});

describe('loan officer page boundaries', () => {
  it('chooses embed chrome before the loan officer page shell', () => {
    expect(calculatorChromeMode(true, true)).toBe('embed');
    expect(calculatorChromeMode(true, false)).toBe('embed');
    expect(calculatorChromeMode(false, true)).toBe('lo');
    expect(calculatorChromeMode(false, false)).toBe('site');
  });

  it('keeps marketing chrome and the embed chip out of the loan officer calculator body', () => {
    const layout = readFileSync(path.join(root, 'components/mui/CalculatorLayout.tsx'), 'utf8');
    const body = readFileSync(path.join(root, 'components/mui/LoCalculatorBody.tsx'), 'utf8');

    expect(layout).toContain("chrome === 'embed'");
    expect(layout).toContain("chrome === 'lo'");
    expect(layout).toContain('Powered by Dett.io');
    expect(layout).toContain('<LoCalculatorBody');

    for (const forbidden of [
      'Header',
      'Footer',
      'RelatedCalculators',
      'ClozableCTA',
      'EmbedThisCalculator',
      'Powered by',
    ]) {
      expect(body).not.toContain(forbidden);
    }
  });

  it('404s unknown profiles, stays out of the sitemap, and is noindex', () => {
    const page = readFileSync(path.join(root, 'app/lo/[slug]/page.tsx'), 'utf8');
    const layout = readFileSync(path.join(root, 'app/lo/[slug]/layout.tsx'), 'utf8');
    const sitemap = readFileSync(path.join(root, 'app/sitemap.ts'), 'utf8');

    expect(existsSync(path.join(root, 'app/lo/page.tsx'))).toBe(false);
    expect(page).toContain('notFound()');
    expect(page).toContain('getPublishableLoProfile');
    expect(page).not.toContain('EmbedProvider');
    const shell = readFileSync(path.join(root, 'components/lo/LoPageShell.tsx'), 'utf8');
    const themeProvider = readFileSync(path.join(root, 'components/lo/LoThemeProvider.tsx'), 'utf8');
    expect(shell).not.toContain('EmbedProvider');
    expect(shell).not.toContain('EmbedThemeProvider');
    expect(themeProvider).toContain('createDettTheme');
    expect(themeProvider).not.toContain('<CssBaseline');
    expect(page).toContain('index: false');
    expect(page).toContain('follow: false');
    expect(layout).toContain('index: false');
    expect(layout).toContain('follow: false');
    expect(sitemap).not.toMatch(/['"`]\/lo/);
    expect(sitemap).not.toContain('/lo/');
  });
});
