import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateAmortization } from '../lib/calculators/amortization';
import { calculateDTI } from '../lib/calculators/dti';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  CROSSOVER_PAYMENT,
  EXAMPLE_AMORTIZATION_HREF,
  EXAMPLE_DTI_HREF,
  EXAMPLE_DTI_INPUTS,
  EXAMPLE_EXTRA_MONTHLY,
  EXAMPLE_HOUSING_SHARE,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_HOUSING,
  EXAMPLE_MONTHLY_PI,
  EXAMPLE_PAYMENT_COUNT,
  EXAMPLE_RATE,
  EXAMPLE_TERM_YEARS,
  EXAMPLE_TOTAL_DEBT_SHARE,
  EXAMPLE_TOTAL_INTEREST,
  FITS_BUDGET,
  FIRST_PAYMENT,
  INTEREST_IS_LARGER_BEFORE_CROSSOVER,
  MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO,
  MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL,
  MORTGAGE_INTEREST_GUIDE_SLUG,
  MORTGAGE_INTEREST_GUIDE_SOURCES,
  PAYMENT_BEFORE_CROSSOVER,
  PRINCIPAL_STAYS_LARGER_AFTER_CROSSOVER,
  YEAR_10,
  YEAR_10_PAYMENT,
  YEAR_5,
  YEAR_5_PAYMENT,
} from '../lib/guides/mortgageInterestGuideExample';
import { DEFAULT_RATES } from '../lib/rates/defaultRates';
import { staticPageLastUpdated } from '../lib/seo/contentDates';

const root = path.resolve(__dirname, '..');

function readRepo(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function stateKeys(source: string, typeName: string): string[] {
  const match = source.match(new RegExp(`useState<${typeName}>\\(\\{([\\s\\S]*?)\\}\\)`));
  expect(match).toBeTruthy();
  return [...match![1].matchAll(/^\s*(\w+):/gm)].map((item) => item[1]);
}

describe('why most of the mortgage payment is interest', () => {
  it('uses the amortization calculator default rate and does not replace it', () => {
    expect(EXAMPLE_RATE).toBe(DEFAULT_RATES.thirtyYearFixed);
    expect(EXAMPLE_LOAN_AMOUNT).toBe(360000);
    expect(EXAMPLE_TERM_YEARS).toBe(30);
    expect(EXAMPLE_EXTRA_MONTHLY).toBe(0);
    expect(readRepo('app/calculators/amortization/page.tsx')).toContain(
      'interestRate: DEFAULT_RATES.thirtyYearFixed'
    );
    expect(readRepo('lib/rates/defaultRates.ts')).toContain('thirtyYearFixed: 7.21');
  });

  it('prefills only the query params useUrlInputs can read', () => {
    const page = readRepo('app/calculators/amortization/page.tsx');
    const keys = stateKeys(page, 'AmortizationInputs');
    expect(keys).toEqual(['loanAmount', 'interestRate', 'loanTerm', 'extraMonthlyPayment']);

    const url = new URL(EXAMPLE_AMORTIZATION_HREF, 'https://dett.io');
    expect(url.pathname).toBe('/calculators/amortization');
    expect([...url.searchParams.keys()]).toEqual(keys);
    expect(url.searchParams.get('loanAmount')).toBe('360000');
    expect(url.searchParams.get('interestRate')).toBe(String(DEFAULT_RATES.thirtyYearFixed));
    expect(url.searchParams.get('loanTerm')).toBe('30');
    expect(url.searchParams.get('extraMonthlyPayment')).toBe('0');

    const dtiKeys = stateKeys(readRepo('app/calculators/dti/page.tsx'), 'DTIInputs');
    const dtiUrl = new URL(EXAMPLE_DTI_HREF, 'https://dett.io');
    expect(dtiUrl.pathname).toBe('/calculators/dti');
    for (const key of dtiKeys) {
      expect(dtiUrl.searchParams.get(key)).toBe(String(EXAMPLE_DTI_INPUTS[key as keyof typeof EXAMPLE_DTI_INPUTS]));
    }
    expect(dtiUrl.searchParams.get('carPayments')).toBe('0');
    expect(dtiUrl.searchParams.get('studentLoans')).toBe('0');
    expect(dtiUrl.searchParams.get('creditCardMinimums')).toBe('0');
    expect(dtiUrl.searchParams.get('otherDebts')).toBe('400');
  });

  it('matches the amortization schedule and the DTI calculator', () => {
    const result = calculateAmortization({
      loanAmount: EXAMPLE_LOAN_AMOUNT,
      interestRate: EXAMPLE_RATE,
      loanTerm: EXAMPLE_TERM_YEARS,
      extraMonthlyPayment: EXAMPLE_EXTRA_MONTHLY,
    });
    const rows = result.amortizationSchedule.schedule;
    const crossoverIndex = rows.findIndex((row) => row.principal > row.interest);

    expect(FIRST_PAYMENT.interest).toBe(rows[0].interest);
    expect(FIRST_PAYMENT.principal).toBe(rows[0].principal);
    expect(FIRST_PAYMENT.payment).toBe(rows[0].payment);
    expect(YEAR_5_PAYMENT).toMatchObject({
      month: 60,
      principal: rows[59].principal,
      interest: rows[59].interest,
      balance: rows[59].balance,
    });
    expect(YEAR_10_PAYMENT).toMatchObject({
      month: 120,
      principal: rows[119].principal,
      interest: rows[119].interest,
      balance: rows[119].balance,
    });
    expect(YEAR_5.totalPrincipal).toBe(result.amortizationSchedule.yearlySummary[4].totalPrincipal);
    expect(YEAR_5.totalInterest).toBe(result.amortizationSchedule.yearlySummary[4].totalInterest);
    expect(YEAR_10.totalPrincipal).toBe(result.amortizationSchedule.yearlySummary[9].totalPrincipal);
    expect(YEAR_10.totalInterest).toBe(result.amortizationSchedule.yearlySummary[9].totalInterest);
    expect(CROSSOVER_PAYMENT.month).toBe(crossoverIndex + 1);
    expect(PAYMENT_BEFORE_CROSSOVER.month).toBe(crossoverIndex);
    expect(rows[crossoverIndex].principal).toBeGreaterThan(rows[crossoverIndex].interest);
    expect(rows[crossoverIndex - 1].interest).toBeGreaterThan(rows[crossoverIndex - 1].principal);
    expect(INTEREST_IS_LARGER_BEFORE_CROSSOVER).toBe(true);
    expect(PRINCIPAL_STAYS_LARGER_AFTER_CROSSOVER).toBe(true);
    expect(EXAMPLE_MONTHLY_PI).toBe(result.details.monthlyPayment);
    expect(EXAMPLE_TOTAL_INTEREST).toBe(result.details.totalInterest);
    expect(EXAMPLE_PAYMENT_COUNT).toBe(result.details.numberOfPayments);

    expect(FIRST_PAYMENT.interest).toBe(2163);
    expect(FIRST_PAYMENT.principal).toBe(283.08);
    expect(EXAMPLE_MONTHLY_PI).toBe(2446.08);
    expect(YEAR_5_PAYMENT.interest).toBe(2042.99);
    expect(YEAR_5_PAYMENT.principal).toBe(403.08);
    expect(YEAR_10_PAYMENT.interest).toBe(1868.66);
    expect(YEAR_10_PAYMENT.principal).toBe(577.42);
    expect(CROSSOVER_PAYMENT.month).toBe(246);
    expect(CROSSOVER_PAYMENT.principal).toBe(1228.25);
    expect(CROSSOVER_PAYMENT.interest).toBe(1217.82);
    expect(EXAMPLE_TOTAL_INTEREST).toBe(520587);

    const dti = calculateDTI({ ...EXAMPLE_DTI_INPUTS });
    expect(EXAMPLE_HOUSING_SHARE).toBe(dti.details.frontEndDTI);
    expect(EXAMPLE_TOTAL_DEBT_SHARE).toBe(dti.details.backEndDTI);
    expect(EXAMPLE_MONTHLY_HOUSING).toBe(dti.details.housingCosts);
    expect(EXAMPLE_HOUSING_SHARE).toBe(27.7);
    expect(EXAMPLE_TOTAL_DEBT_SHARE).toBe(31.3);
    expect(FITS_BUDGET).toBe(true);
  });

  it('registers the guide, the sitemap date, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === MORTGAGE_INTEREST_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe('Why Is Most of My Mortgage Payment Going to Interest?');
    expect(guide?.category).toBe('cost');
    expect(guide?.datePublished).toBe(MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-05');
    expect(guide?.calculators[0]?.href).toBe(EXAMPLE_AMORTIZATION_HREF);
    expect(guide?.calculators[1]?.href).toBe(EXAMPLE_DTI_HREF);
    expect(guideFaqs[MORTGAGE_INTEREST_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL).toBe('December 5, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('WhyMostOfMyMortgagePaymentIsInterest');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');

    const clozable = new URL(
      getClozableUrl({ placement: 'guide', calculatorSlug: MORTGAGE_INTEREST_GUIDE_SLUG })
    );
    expect(clozable.searchParams.get('utm_content')).toBe(MORTGAGE_INTEREST_GUIDE_SLUG);
  });

  it('cites only CFPB, Fannie Mae, and Freddie Mac pages', () => {
    const allowed = ['consumerfinance.gov', 'fanniemae.com', 'freddiemac.com'];
    expect(MORTGAGE_INTEREST_GUIDE_SOURCES.length).toBeGreaterThanOrEqual(6);
    for (const source of MORTGAGE_INTEREST_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and rate promises', () => {
    const copy = [
      readRepo('lib/guides/WhyMostOfMyMortgagePaymentIsInterest.tsx'),
      readRepo('lib/guides/mortgageInterestGuideExample.ts'),
    ].join('\n');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guarantee/i);
    expect(copy).not.toContain('6.75');
    expect(copy).toContain('Last reviewed {MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('/guides/pay-extra-mortgage-or-invest');
    expect(copy).toContain('/compare/biweekly-vs-extra-payments');
    expect(copy).toContain('/compare/15-vs-30-year');
    expect(copy).toContain('/learn/amortization');
    expect(copy).not.toMatch(/\$\d/);
  });
});
