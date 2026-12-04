import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LoComplianceFooter } from '../components/lo/LoComplianceFooter';
import { LoIllustrationLabel } from '../components/lo/LoIllustrationLabel';
import {
  ILLUSTRATION_LABEL_AFTER_NAMES,
  ILLUSTRATION_LABEL_AFTER_SOURCE,
  ILLUSTRATION_LABEL_BEFORE_SOURCE,
  LICENSING_LINE,
  LO_SUPPLIED_STATE_NOTE,
  NOT_A_COMMITMENT_LINE,
  TECHNOLOGY_LINE,
  equalHousingLabel,
  illustrationLabelText,
  illustrationSourceFill,
} from '../lib/lo/compliance';
import {
  nmlsCompanyConsumerAccessUrl,
  stateDisclosureLines,
  toPublicLoProfile,
  type LoProfileHeaderSource,
} from '../lib/lo/display';
import { RATES_AS_OF_LABEL, formatRateWeekLabel } from '../lib/rates/defaultRates';
import { servedRateAttribution } from '../lib/rates/servedRateLabel';
import type { MarketRates } from '../lib/rates/types';

const root = path.join(__dirname, '..');

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function textOf(html: string): string {
  return html.replace(/<[^>]+>/g, '');
}

function profile(overrides: Partial<LoProfileHeaderSource> = {}): LoProfileHeaderSource {
  return {
    nmls_manually_verified: true,
    published: true,
    billing_exempt: false,
    subscription_status: 'active',
    full_name: 'Casey Rivera',
    photo_url: null,
    tagline: 'Sample loan officer page. Not a real originator.',
    individual_nmls_id: '0000001',
    company_legal_name: 'Fictional Harbor Mortgage LLC',
    company_dba: 'Harbor Home Loans',
    company_nmls_id: '0000002',
    phone: '512-555-0199',
    email: 'casey.rivera@example.com',
    preapproval_url: null,
    primary_color: '#196bc0',
    licensed_states: ['TX', 'CO'],
    address: '100 Sample Street, Suite 200, Austin, TX 78701',
    state_disclosures: {
      TX: 'Sample Texas licensing line for fictional Casey Rivera.',
      CO: 'Sample Colorado licensing line for fictional Casey Rivera.',
      CA: 'Must not render. California is not a named state.',
      WA: '   ',
      NY: 12,
    },
    equal_housing_variant: 'opportunity',
    state_license_info: { TX: { license_type: 'mortgage_company' } },
    ...overrides,
  };
}

function pmms(overrides: Partial<MarketRates> = {}): MarketRates {
  return {
    rate30: 7.21,
    rate15: 6.54,
    asOf: '2026-11-25',
    source: 'pmms',
    sourceLabel: 'Freddie Mac PMMS',
    personalized: false,
    ...overrides,
  };
}

const COMPANY = 'Fictional Harbor Mortgage LLC, DBA Harbor Home Loans';

describe('state licensing lines', () => {
  it('keeps stored text only for states the profile names', () => {
    expect(
      stateDisclosureLines(['CO', 'WA', 'TX', 'TX'], {
        TX: '  Sample Texas licensing line. ',
        CO: 'Sample Colorado licensing line.',
        CA: 'Must not render.',
        WA: '   ',
        NY: 12,
      }),
    ).toEqual([
      { code: 'CO', text: 'Sample Colorado licensing line.' },
      { code: 'TX', text: 'Sample Texas licensing line.' },
    ]);
    expect(stateDisclosureLines(['TX'], null)).toEqual([]);
    expect(stateDisclosureLines(['TX'], ['not an object'])).toEqual([]);
  });
});

describe('Section 3 illustration label', () => {
  it('uses the live Freddie Mac PMMS name and the CSV week', () => {
    const text = illustrationLabelText({
      loName: 'Casey Rivera',
      companyName: COMPANY,
      attribution: servedRateAttribution({
        rates: pmms({ asOf: '2026-01-08', rate30: 6.16 }),
        rateKeys: ['thirtyYearFixed'],
      }),
    });
    expect(text).toBe(
      'The starting rate in this calculator is a recent national market average (Freddie Mac PMMS, week of January 8, 2026), shown for illustration only. It is not an APR and not a rate quote, offer or commitment to lend from Casey Rivera or Fictional Harbor Mortgage LLC, DBA Harbor Home Loans. Your actual rate, APR and payment depend on your credit, loan amount, property and other factors. Results are estimates and may not include taxes, insurance, mortgage insurance or HOA dues unless shown.',
    );
    expect(text.startsWith(ILLUSTRATION_LABEL_BEFORE_SOURCE)).toBe(true);
    expect(text).toContain(ILLUSTRATION_LABEL_AFTER_SOURCE);
    expect(text.endsWith(ILLUSTRATION_LABEL_AFTER_NAMES));
  });

  it('uses the stored defaultRates week when the feed is unavailable', () => {
    const text = illustrationLabelText({
      loName: 'Casey Rivera',
      companyName: 'Fictional Harbor Mortgage LLC',
      attribution: servedRateAttribution({ rates: null, rateKeys: ['thirtyYearFixed'] }),
    });
    expect(text).toContain(`(Freddie Mac PMMS, ${RATES_AS_OF_LABEL})`);
    expect(text).toContain('from Casey Rivera or Fictional Harbor Mortgage LLC.');
    expect(text).not.toContain('DBA');
  });

  it('does not name Freddie Mac PMMS for non-PMMS, mixed, or unknown products', () => {
    const cases = [
      servedRateAttribution({ rates: pmms({ asOf: '2026-01-08' }), rateKeys: ['fha30'] }),
      servedRateAttribution({ rates: pmms(), rateKeys: ['va30'] }),
      servedRateAttribution({
        rates: pmms(),
        rateKeys: ['thirtyYearFixed', 'fiveOneArm', 'fifteenYearFixed'],
      }),
      servedRateAttribution({
        rates: pmms({ source: 'ratesboard', sourceLabel: 'Ratesboard', asOf: '2026-03-05' }),
        rateKeys: ['thirtyYearFixed'],
      }),
      servedRateAttribution({ rates: pmms(), rateKeys: null }),
      null,
    ];
    for (const attribution of cases) {
      const text = illustrationLabelText({
        loName: 'Casey Rivera',
        companyName: COMPANY,
        attribution,
      });
      expect(text, illustrationSourceFill(attribution)).not.toMatch(/Freddie|PMMS/);
      expect(text).toContain('a recent national market average');
      expect(text).toContain(attribution?.weekLabel ?? RATES_AS_OF_LABEL);
      expect(text).not.toContain('Ratesboard');
      expect(text).not.toContain('January 8, 2026');
    }
  });

  it('never formats today as the as-of week', () => {
    const source = [
      'lib/lo/compliance.ts',
      'components/lo/LoIllustrationLabel.tsx',
      'components/lo/LoComplianceFooter.tsx',
    ]
      .map(read)
      .join('\n');
    expect(source).not.toMatch(/new Date|Date\.now|toISOString/);
    const todayWeek = formatRateWeekLabel(new Date().toISOString().slice(0, 10));
    if (todayWeek !== RATES_AS_OF_LABEL) {
      const fallback = illustrationLabelText({
        loName: 'Casey Rivera',
        companyName: COMPANY,
        attribution: servedRateAttribution({ rates: null, rateKeys: ['thirtyYearFixed'] }),
      });
      expect(fallback).not.toContain(todayWeek);
    }
  });
});

describe('loan officer compliance footer', () => {
  it('renders every required line, NMLS links, and only the named state text', () => {
    const view = toPublicLoProfile(profile());
    expect(view).not.toBeNull();
    const html = renderToStaticMarkup(<LoComplianceFooter profile={view!} />);
    const text = textOf(html);

    expect(text).toContain(TECHNOLOGY_LINE);
    expect(html.indexOf('<a')).toBeGreaterThan(html.indexOf(TECHNOLOGY_LINE));
    expect(html).not.toContain('href="https://dett.io');
    expect(html).not.toContain('href="http://dett.io');

    expect(text).toContain('Casey Rivera');
    expect(text).toContain('0000001');
    expect(html).toContain(`href="${view!.nmlsUrl}"`);
    expect(view!.nmlsUrl).toBe('https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/0000001');

    expect(text).toContain(COMPANY);
    expect(text).toContain('0000002');
    expect(html).toContain('href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/0000002"');
    expect(nmlsCompanyConsumerAccessUrl('0000002')).toBe(
      'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/0000002',
    );
    expect(text).toContain('100 Sample Street, Suite 200, Austin, TX 78701');
    expect(text).toContain('512-555-0199');
    expect(html).toContain('href="tel:5125550199"');

    expect(text).toContain(LICENSING_LINE);
    expect(html).not.toContain('href="https://www.nmlsconsumeraccess.org"');
    expect(html).not.toContain('href="http://www.nmlsconsumeraccess.org"');

    expect(text).toContain(LO_SUPPLIED_STATE_NOTE);
    // Lines come from the state rules now, not stored text.
    expect(text).not.toContain('Sample Texas licensing line');
    // Colorado has its own licensure sentence, so it stays out of the generic one.
    expect(text).toContain('Casey Rivera is licensed in Texas.');
    expect(text).toContain('Regulated by the Division of Real Estate.');
    expect(text).toContain('Texas Department of Savings and Mortgage Lending');
    expect(text).not.toContain('California');
    expect(text).not.toContain('Must not render');

    expect(text).toContain('Equal Housing Opportunity');
    expect(text).not.toContain('Equal Housing Lender');
    expect(html).toContain('data-hud-logo="opportunity"');
    expect(html).toContain('src="/compliance/equal-housing-opportunity.svg"');
    expect(html).toContain('alt="Equal Housing Opportunity"');

    expect(text).toContain(NOT_A_COMMITMENT_LINE);
    expect(equalHousingLabel('lender')).toBe('Equal Housing Lender');
    expect(equalHousingLabel('opportunity')).toBe('Equal Housing Opportunity');
  });

  it('switches the Equal Housing words for the lender variant and omits a missing DBA', () => {
    const view = toPublicLoProfile(
      profile({
        company_dba: null,
        equal_housing_variant: 'lender',
        licensed_states: ['TX'],
        state_disclosures: { TX: 'Sample Texas licensing line.', CO: 'Named nowhere.' },
      }),
    );
    const html = renderToStaticMarkup(<LoComplianceFooter profile={view!} />);
    const text = textOf(html);
    expect(text).toContain('Equal Housing Lender');
    expect(text).not.toContain('Equal Housing Opportunity');
    expect(text).toContain('Fictional Harbor Mortgage LLC');
    expect(text).not.toContain('DBA');
    expect(text).toContain('Casey Rivera is licensed in Texas.');
    expect(text).not.toContain('Sample Texas licensing line');
    expect(text).not.toContain('Named nowhere');
    expect(html).toContain('src="/compliance/equal-housing-lender.svg"');
  });
});

describe('label placement on the loan officer page', () => {
  it('puts the shell label above the calculator slot and the footer on the page', () => {
    const view = read('components/lo/LoPageView.tsx');
    const labelAt = view.indexOf('<LoShellIllustrationLabel');
    const workspaceAt = view.indexOf('<LoCalculatorWorkspace');
    const footerAt = view.indexOf('<LoComplianceFooter');
    expect(labelAt).toBeGreaterThan(-1);
    expect(view).toContain('Plan your numbers');
    expect(view).not.toContain('Estimates only. Not a loan offer, pre-approval');
    expect(workspaceAt).toBeGreaterThan(labelAt);
    expect(footerAt).toBeGreaterThan(workspaceAt);

    const frame = read('components/lo/LoCalculatorFrame.tsx');
    const frameLabel = frame.indexOf('<LoIllustrationLabel');
    const calculatorAt = frame.indexOf('<Box data-pdf-capture');
    expect(frameLabel).toBeGreaterThan(-1);
    expect(calculatorAt).toBeGreaterThan(frameLabel);

    const label = read('components/lo/LoIllustrationLabel.tsx');
    expect(label).toContain('variant="body1"');
    expect(label).not.toContain('variant="caption"');
    expect(label).toContain('profile.companyLine');
    expect(label).toContain('servedRateAttribution');
    expect(label).not.toContain('get this payment');
  });

  it('renders the fallback label in body type above a calculator and hides the short as-of note on the LO page', () => {
    const view = toPublicLoProfile(profile())!;
    const html = renderToStaticMarkup(<LoIllustrationLabel profile={view} calculatorSlug="affordability" />);
    expect(html).toContain('MuiTypography-body1');
    expect(html).not.toContain('MuiTypography-caption');
    expect(textOf(html)).toContain(`(Freddie Mac PMMS, ${RATES_AS_OF_LABEL})`);
    expect(textOf(html)).toContain(`from Casey Rivera or ${COMPANY}.`);
    expect(textOf(html).toLowerCase()).not.toContain('get this payment');
    expect(textOf(html).toLowerCase()).not.toContain('your rate');

    const fha = textOf(renderToStaticMarkup(<LoIllustrationLabel profile={view} calculatorSlug="fha" />));
    expect(fha).not.toMatch(/Freddie|PMMS/);
    expect(fha).toContain(RATES_AS_OF_LABEL);

    const note = read('components/mui/calculator/MarketRateNote.tsx');
    expect(note).toContain('useIsLoPage');
    expect(note).toContain('onLoanOfficerPage || !attribution');
  });

  it('leaves the site-wide marketing footer alone', () => {
    const footer = read('components/mui/Footer.tsx');
    expect(footer).not.toContain('LoComplianceFooter');
    expect(footer).not.toContain('Technology by Dett.io');
    expect(footer).not.toContain(LICENSING_LINE);
    expect(footer).not.toContain(NOT_A_COMMITMENT_LINE);
    expect(footer).not.toContain('www.nmlsconsumeraccess.org');
  });
});
