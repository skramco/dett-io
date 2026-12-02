import { describe, expect, it } from 'vitest';
import { calculateMortgageCost } from '../lib/calculators/mortgageCost';
import { toPublicLoProfile, type LoProfileHeaderSource } from '../lib/lo/display';
import { sanitizeFlyer, type FlyerData } from '../lib/lo/flyer';
import { flyerEmailProps, parseFlyerEmailRequest } from '../lib/lo/flyerEmail';
import {
  computeFlyerScenario,
  defaultFlyerScenario,
  defaultRateForTerm,
  normalizeScenario,
  scenarioFromSearch,
  scenarioToSearch,
  stateFromAddress,
} from '../lib/lo/flyerPayment';
import { DEFAULT_RATES } from '../lib/rates/defaultRates';

function flyer(overrides: Partial<FlyerData> = {}): FlyerData {
  const base = sanitizeFlyer({ address: '1847 Oak Hollow Dr, Austin, TX 78704', listPrice: 585000 });
  if (!base) throw new Error('fixture');
  return { ...base, ...overrides };
}

const source: LoProfileHeaderSource = {
  nmls_manually_verified: true,
  published: true,
  billing_exempt: false,
  subscription_status: 'active',
  full_name: 'Casey Rivera',
  photo_url: null,
  tagline: null,
  individual_nmls_id: '0000001',
  company_legal_name: 'Fictional Harbor Mortgage LLC',
  company_dba: 'Harbor Home Loans',
  company_nmls_id: '0000002',
  phone: '512-555-0199',
  email: 'casey.rivera@example.com',
  preapproval_url: null,
  primary_color: '#196bc0',
  licensed_states: ['TX'],
  address: '100 Sample Street, Austin, TX 78701',
  state_disclosures: {},
  equal_housing_variant: 'opportunity',
} as LoProfileHeaderSource;

describe('flyer calculator defaults', () => {
  it('uses listing tax and HOA when present and sample numbers otherwise', () => {
    expect(defaultFlyerScenario(flyer({ annualPropertyTax: 10530, hoaMonthly: 45 }))).toMatchObject({
      downPercent: 20,
      rate: DEFAULT_RATES.thirtyYearFixed,
      termYears: 30,
      propertyTaxAnnual: 10530,
      hoaMonthly: 45,
      insuranceAnnual: Math.round(585000 * 0.0035),
    });
    expect(defaultFlyerScenario(flyer()).propertyTaxAnnual).toBe(Math.round(585000 * 0.011));
  });

  it('picks a rate for each term', () => {
    expect(defaultRateForTerm(30)).toBe(DEFAULT_RATES.thirtyYearFixed);
    expect(defaultRateForTerm(15)).toBe(DEFAULT_RATES.fifteenYearFixed);
    const twenty = defaultRateForTerm(20);
    expect(twenty).toBeGreaterThan(DEFAULT_RATES.fifteenYearFixed);
    expect(twenty).toBeLessThan(DEFAULT_RATES.thirtyYearFixed);
  });

  it('clamps typed values into calculator ranges', () => {
    const clean = normalizeScenario({
      downPercent: 140,
      rate: -2,
      termYears: 25 as 30,
      creditScore: 990,
      propertyTaxAnnual: Number.NaN,
      insuranceAnnual: -5,
      hoaMonthly: 12.345,
    });
    expect(clean).toEqual({
      downPercent: 100,
      rate: 0.1,
      termYears: 30,
      creditScore: 850,
      propertyTaxAnnual: 0,
      insuranceAnnual: 0,
      hoaMonthly: 12.35,
    });
  });
});

describe('flyer calculator results', () => {
  const scenario = defaultFlyerScenario(flyer({ annualPropertyTax: 10530, hoaMonthly: 45 }));

  it('matches the True Monthly Cost calculator', () => {
    const result = computeFlyerScenario(585000, scenario, '1847 Oak Hollow Dr, Austin, TX 78704');
    const direct = calculateMortgageCost({
      homePrice: 585000,
      downPayment: 117000,
      interestRate: scenario.rate,
      loanTerm: 30,
      propertyTax: scenario.propertyTaxAnnual,
      homeInsurance: scenario.insuranceAnnual,
      hoaFees: 45,
      creditScore: scenario.creditScore,
      pmi: 0,
    }).details as Record<string, number>;
    expect(result.monthlyTotal).toBe(direct.totalMonthlyPayment);
    expect(result.downPayment).toBe(117000);
    expect(result.pmi).toBe(0);
    expect(result.cashToClose).toBeGreaterThan(117000);
    expect(result.incomeToQualify).toBe(Math.round((result.monthlyTotal * 12) / 0.28));
  });

  it('adds PMI under 20% down and lists the current down payment among the options', () => {
    const result = computeFlyerScenario(585000, { ...scenario, downPercent: 7 });
    expect(result.pmi).toBeGreaterThan(0);
    expect(result.downOptions.map((option) => option.percent)).toEqual([5, 7, 10, 20]);
    const [lower, current, higher] = result.rateMoves;
    expect(current.current).toBe(true);
    expect(lower.monthlyTotal).toBeLessThan(current.monthlyTotal);
    expect(higher.monthlyTotal).toBeGreaterThan(current.monthlyTotal);
  });

  it('reads the state from the address', () => {
    expect(stateFromAddress('1847 Oak Hollow Dr, Austin, TX 78704')).toBe('TX');
    expect(stateFromAddress('9 Elm Rd, Denver, CO, 80202-1234')).toBe('CO');
    expect(stateFromAddress('No state here')).toBe('');
  });
});

describe('flyer links', () => {
  it('round trips the buyer numbers through the URL', () => {
    const scenario = { ...defaultFlyerScenario(flyer()), downPercent: 10, rate: 6.5, termYears: 15 as const };
    expect(scenarioFromSearch(`?${scenarioToSearch(scenario)}`, defaultFlyerScenario(flyer()))).toEqual(scenario);
  });

  it('ignores junk and keeps the fallback when nothing is set', () => {
    const fallback = defaultFlyerScenario(flyer());
    expect(scenarioFromSearch('?utm_source=qr', fallback)).toBe(fallback);
    expect(scenarioFromSearch('?down=abc&rate=6', fallback)).toEqual({ ...fallback, rate: 6 });
  });
});

describe('flyer numbers email', () => {
  const scenario = defaultFlyerScenario(flyer());

  it('accepts a valid request and normalizes the numbers', () => {
    const parsed = parseFlyerEmailRequest({
      slug: 'casey-rivera',
      email: ' Buyer@Example.com ',
      scenario: { ...scenario, downPercent: 150 },
    });
    expect(parsed?.email).toBe('buyer@example.com');
    expect(parsed?.scenario.downPercent).toBe(100);
  });

  it('rejects bad emails and missing numbers', () => {
    expect(parseFlyerEmailRequest({ slug: 'casey-rivera', email: 'nope', scenario })).toBeNull();
    expect(parseFlyerEmailRequest({ slug: 'casey-rivera', email: 'a@b.co, c@d.co', scenario })).toBeNull();
    expect(parseFlyerEmailRequest({ slug: 'casey-rivera', email: 'a@b.co', scenario: { rate: 6 } })).toBeNull();
    expect(parseFlyerEmailRequest({ email: 'a@b.co', scenario })).toBeNull();
  });

  it('builds the email in the officer brand with a link that reopens the numbers', () => {
    const profile = toPublicLoProfile(source);
    if (!profile) throw new Error('profile fixture');
    const props = flyerEmailProps({
      flyer: flyer(),
      profile,
      scenario,
      result: computeFlyerScenario(585000, scenario),
      pageUrl: 'https://dett.io/lo/casey-rivera/p/abc',
    });
    expect(props.brandColor.toLowerCase()).toBe('#196bc0');
    expect(props.reopenUrl).toBe(`https://dett.io/lo/casey-rivera/p/abc?${scenarioToSearch(scenario)}`);
    expect(props.loLine).toContain('NMLS #0000001');
    expect(props.complianceLine).toContain('Fictional Harbor Mortgage LLC, NMLS #0000002');
  });
});
