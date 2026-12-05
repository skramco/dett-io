import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateInterestSensitivity } from '../lib/calculators/interestSensitivity';
import { monthlyPayment } from '../lib/calculators/mortgageMath';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import { parseInputsFromSearchParams } from '../lib/share/calculatorState';
import {
  EXAMPLE_ANNUAL_TAX,
  EXAMPLE_FULL_PCT_IMPACT,
  EXAMPLE_HALF_PCT_IMPACT,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_QUARTER_PCT_IMPACT,
  EXAMPLE_RATE,
  RATE_SENSITIVITY_EXAMPLE_DTI_HREF,
  RATE_SENSITIVITY_EXAMPLE_HREF,
  RATE_SENSITIVITY_EXAMPLE_ROWS,
  RATE_SENSITIVITY_GUIDE_REVIEWED_ISO,
  RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL,
  RATE_SENSITIVITY_GUIDE_SLUG,
  RATE_SENSITIVITY_GUIDE_SOURCES,
  exampleRow,
} from '../lib/guides/rateSensitivityGuideExample';
import { DEFAULT_RATES } from '../lib/rates/defaultRates';
import { staticPageLastUpdated } from '../lib/seo/contentDates';

const root = path.resolve(__dirname, '..');

function readRepo(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

const calculatorDefaults = {
  loanAmount: 360000,
  baseRate: DEFAULT_RATES.thirtyYearFixed,
  loanTerm: 30,
  propertyTaxRate: 1.2,
  homeInsuranceAnnual: 1800,
  closingDate: '',
};

describe('how much a higher rate changes the payment guide', () => {
  it('tracks the calculator default 30-year rate and does not replace it', () => {
    expect(DEFAULT_RATES.thirtyYearFixed).toBe(7.21);
    expect(EXAMPLE_RATE).toBe(DEFAULT_RATES.thirtyYearFixed);
    expect(EXAMPLE_LOAN_AMOUNT).toBe(360000);
    expect(RATE_SENSITIVITY_EXAMPLE_HREF).toContain('baseRate=7.21');
    expect(RATE_SENSITIVITY_EXAMPLE_HREF).not.toContain('closingDate');
  });

  it('prefills only inputs the interest sensitivity calculator reads', () => {
    const url = new URL(RATE_SENSITIVITY_EXAMPLE_HREF, 'https://dett.io');
    expect(url.pathname).toBe('/calculators/interest-sensitivity');
    const parsed = parseInputsFromSearchParams(url.searchParams, calculatorDefaults);
    expect(parsed).toEqual({
      loanAmount: 360000,
      baseRate: 7.21,
      loanTerm: 30,
      propertyTaxRate: 1.2,
      homeInsuranceAnnual: 1800,
    });
    expect(url.searchParams.has('closingDate')).toBe(false);
  });

  it('matches the interest sensitivity calculator on every charted rate', () => {
    const result = calculateInterestSensitivity({
      loanAmount: EXAMPLE_LOAN_AMOUNT,
      baseRate: EXAMPLE_RATE,
      loanTerm: 30,
      propertyTaxRate: 1.2,
      homeInsuranceAnnual: 1800,
    });
    const chart = result.chartData as { rate: string; monthlyPayment: number; totalInterest: number }[];

    expect(chart).toHaveLength(RATE_SENSITIVITY_EXAMPLE_ROWS.length);
    expect(result.details.quarterPctImpact).toBe(EXAMPLE_QUARTER_PCT_IMPACT);
    expect(result.details.halfPctImpact).toBe(EXAMPLE_HALF_PCT_IMPACT);
    expect(result.details.fullPctImpact).toBe(EXAMPLE_FULL_PCT_IMPACT);

    for (const row of RATE_SENSITIVITY_EXAMPLE_ROWS) {
      const chartRow = chart.find((item) => item.rate === row.rateLabel);
      const rawPI = monthlyPayment(EXAMPLE_LOAN_AMOUNT, row.rate, 360);
      expect(chartRow?.monthlyPayment).toBe(row.monthlyPI);
      expect(chartRow?.totalInterest).toBe(row.totalInterest);
      expect(row.monthlyPI).toBe(Math.round(rawPI));
      expect(row.monthlyHousing).toBe(Math.round(rawPI + EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE));
      expect(row.monthlyPI + EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE).toBe(row.monthlyHousing);
    }
  });

  it('refuses a higher rate whose payment misses a budget line', () => {
    const base = exampleRow(0);
    const quarter = exampleRow(0.25);
    const half = exampleRow(0.5);
    const full = exampleRow(1);

    expect(base.fitsBudget).toBe(true);
    expect(base.monthlyPI).toBe(2446);
    expect(base.paymentChange).toBe(0);
    expect(base.housingRoom).toBe(34);
    expect(base.totalDebtRoom).toBe(114);

    expect(quarter.fitsBudget).toBe(false);
    expect(quarter.fitsHousingLine).toBe(false);
    expect(quarter.fitsTotalDebtLine).toBe(true);
    expect(quarter.paymentChange).toBe(61);

    expect(half.fitsBudget).toBe(false);
    expect(half.fitsHousingLine).toBe(false);
    expect(half.fitsTotalDebtLine).toBe(false);
    expect(half.paymentChange).toBe(123);
    expect(EXAMPLE_HALF_PCT_IMPACT).toBe(122);

    expect(full.fitsBudget).toBe(false);
    expect(full.paymentChange).toBe(248);
    expect(EXAMPLE_FULL_PCT_IMPACT).toBe(244);
    expect(full.totalDebtShare).toBeGreaterThan(36);
    expect(full.totalDebtShare).toBeLessThan(45);

    for (const row of RATE_SENSITIVITY_EXAMPLE_ROWS) {
      if (!row.fitsBudget) {
        expect(row.housingShare > 28 || row.totalDebtShare > 36).toBe(true);
      }
    }
  });

  it('prefills the DTI check so housing matches the example default rate', () => {
    const url = new URL(RATE_SENSITIVITY_EXAMPLE_DTI_HREF, 'https://dett.io');
    const base = exampleRow(0);
    const mortgage = Number(url.searchParams.get('mortgagePayment'));
    const tax = Number(url.searchParams.get('propertyTax')) / 12;
    const insurance = Number(url.searchParams.get('homeInsurance')) / 12;
    expect(url.pathname).toBe('/calculators/dti');
    expect(mortgage + tax + insurance).toBe(base.monthlyHousing);
    expect(tax).toBe(EXAMPLE_MONTHLY_TAX);
    expect(Number(url.searchParams.get('propertyTax'))).toBe(EXAMPLE_ANNUAL_TAX);
    expect(url.searchParams.get('monthlyGrossIncome')).toBe('11000');
    expect(url.searchParams.get('otherDebts')).toBe('800');
  });

  it('registers the guide with a 2026-12-05 review date', () => {
    const guide = guides.find((item) => item.slug === RATE_SENSITIVITY_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe('How Much Does a Higher Rate Change My Mortgage Payment?');
    expect(guide?.datePublished).toBe(RATE_SENSITIVITY_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-05');
    expect(guide?.calculators[0]?.href).toBe(RATE_SENSITIVITY_EXAMPLE_HREF);
    expect(guideFaqs[RATE_SENSITIVITY_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL).toBe('December 5, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${RATE_SENSITIVITY_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('HowMuchDoesAHigherRateChange');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(readRepo('app/guides/page.tsx')).toContain('guideCategories');
  });

  it('cites only CFPB, Fannie Mae, and Freddie Mac pages', () => {
    const allowed = ['consumerfinance.gov', 'fanniemae.com', 'freddiemac.com'];
    expect(RATE_SENSITIVITY_GUIDE_SOURCES.length).toBeGreaterThanOrEqual(4);
    for (const source of RATE_SENSITIVITY_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and rate promises', () => {
    const copy = [
      readRepo('lib/guides/HowMuchDoesAHigherRateChange.tsx'),
      readRepo('lib/guides/rateSensitivityGuideExample.ts'),
    ].join('\n');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guarantee/i);
    expect(copy).toContain('Last reviewed {RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('/guides/should-i-refinance');
    expect(copy).toContain('/guides/true-monthly-mortgage-payment');
    expect(copy).toContain('/guides/how-much-is-pmi');
    expect(copy).not.toContain('6.75');
  });
});
