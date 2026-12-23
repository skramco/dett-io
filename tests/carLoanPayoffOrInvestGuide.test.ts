import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateDTI } from '../lib/calculators/dti';
import { calculatePayoff } from '../lib/calculators/payoff';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE,
  DTI_EXTRA_200_HREF,
  DTI_EXTRA_200_INPUTS,
  DTI_EXTRA_200_RESULT,
  DTI_EXTRA_600_HREF,
  DTI_EXTRA_600_INPUTS,
  DTI_EXTRA_600_RESULT,
  DTI_TODAY_HREF,
  DTI_TODAY_INPUTS,
  DTI_TODAY_RESULT,
  EXAMPLE_EXTRA_MONTHLY,
  EXAMPLE_INVEST_RETURN,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_PAYOFF_600_HREF,
  EXAMPLE_PAYOFF_HREF,
  EXAMPLE_PAYOFF_INPUTS,
  EXAMPLE_PAYOFF_INPUT_KEYS,
  EXAMPLE_PAYOFF_RATE_75_HREF,
  EXAMPLE_PAYOFF_RETURN_5_HREF,
  EXAMPLE_RATE,
  EXAMPLE_RATE_HIGH,
  EXAMPLE_TERM_YEARS,
  EXTRA_200_BUDGET,
  EXTRA_200_INTEREST_SAVED,
  EXTRA_200_INVEST_AHEAD,
  EXTRA_200_INVEST_PORTFOLIO,
  EXTRA_200_MONTHS,
  EXTRA_200_MONTHS_SAVED,
  EXTRA_200_PREPAY_PORTFOLIO,
  EXTRA_200_RESULT,
  EXTRA_600_BUDGET,
  EXTRA_600_INTEREST_SAVED,
  EXTRA_600_INVEST_AHEAD,
  EXTRA_600_MONTHS,
  EXTRA_600_RESULT,
  RATE_75_PREPAY_AHEAD,
  RATE_75_RESULT,
  REGULAR_MONTHS,
  REGULAR_PAYMENT,
  REGULAR_PAYMENT_ROUNDED,
  REGULAR_TOTAL_INTEREST,
  RETURN_5_PREPAY_AHEAD,
  RETURN_5_RESULT,
  TODAY_BUDGET,
  TOTAL_DEBT_SHARE_LINE,
  carLoanPayoffOrInvestGuideFaqs,
} from '../lib/guides/carLoanPayoffOrInvestGuideExample';
import sitemap from '../app/sitemap';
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

describe('pay off car loan early or invest', () => {
  it('does not change the payoff calculator defaults and prefills the example fields', () => {
    const page = readRepo('app/calculators/payoff/page.tsx');
    expect(page).toContain('loanAmount: 360000');
    expect(page).toContain('interestRate: DEFAULT_RATES.thirtyYearFixed');
    expect(page).toContain('loanTerm: 30');
    expect(page).toContain('extraMonthlyPayment: 300');
    expect(page).toContain("{ value: 3, label: '3 years' }");
    expect(page).toContain("{ value: 4, label: '4 years' }");
    expect(page).toContain("{ value: 5, label: '5 years' }");
    expect(page).toContain("{ value: 6, label: '6 years' }");
    expect(page).toContain("{ value: 7, label: '7 years' }");
    expect(page).toContain("{ value: 15, label: '15 years' }");
    expect(page).toContain("{ value: 20, label: '20 years' }");
    expect(page).toContain("{ value: 30, label: '30 years' }");

    const keys = stateKeys(page, 'PayoffInputs');
    expect(keys).toEqual([
      'loanAmount',
      'interestRate',
      'loanTerm',
      'extraMonthlyPayment',
      'extraAnnualPayment',
      'lumpSumAmount',
      'lumpSumYear',
      'biweeklyFee',
      'investmentReturn',
    ]);

    const url = new URL(EXAMPLE_PAYOFF_HREF, 'https://dett.io');
    expect(url.pathname).toBe('/calculators/payoff');
    expect([...url.searchParams.keys()]).toEqual([...EXAMPLE_PAYOFF_INPUT_KEYS]);
    expect(url.search).toBe(
      '?loanAmount=24000&interestRate=6.5&loanTerm=5&extraMonthlyPayment=200&extraAnnualPayment=0&lumpSumAmount=0&lumpSumYear=0&investmentReturn=7'
    );
    expect(url.searchParams.get('loanTerm')).toBe('5');
    expect(url.searchParams.get('interestRate')).toBe('6.5');

    expect(EXAMPLE_PAYOFF_600_HREF).toBe(
      '/calculators/payoff?loanAmount=24000&interestRate=6.5&loanTerm=5&extraMonthlyPayment=600&extraAnnualPayment=0&lumpSumAmount=0&lumpSumYear=0&investmentReturn=7'
    );
    expect(EXAMPLE_PAYOFF_RETURN_5_HREF).toBe(
      '/calculators/payoff?loanAmount=24000&interestRate=6.5&loanTerm=5&extraMonthlyPayment=200&extraAnnualPayment=0&lumpSumAmount=0&lumpSumYear=0&investmentReturn=5'
    );
    expect(EXAMPLE_PAYOFF_RATE_75_HREF).toBe(
      '/calculators/payoff?loanAmount=24000&interestRate=7.5&loanTerm=5&extraMonthlyPayment=200&extraAnnualPayment=0&lumpSumAmount=0&lumpSumYear=0&investmentReturn=7'
    );
  });

  it('builds the three DTI checks from the rounded example payments', () => {
    const dtiKeys = stateKeys(readRepo('app/calculators/dti/page.tsx'), 'DTIInputs');
    expect(dtiKeys).toEqual([
      'monthlyGrossIncome',
      'mortgagePayment',
      'propertyTax',
      'homeInsurance',
      'hoaFees',
      'carPayments',
      'studentLoans',
      'creditCardMinimums',
      'personalLoans',
      'childSupport',
      'otherDebts',
    ]);

    expect(DTI_TODAY_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=8000&mortgagePayment=1650&propertyTax=0&homeInsurance=0&hoaFees=0&carPayments=470&studentLoans=275&creditCardMinimums=125&personalLoans=0&childSupport=0&otherDebts=0'
    );
    expect(DTI_EXTRA_200_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=8000&mortgagePayment=1650&propertyTax=0&homeInsurance=0&hoaFees=0&carPayments=670&studentLoans=275&creditCardMinimums=125&personalLoans=0&childSupport=0&otherDebts=0'
    );
    expect(DTI_EXTRA_600_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=8000&mortgagePayment=1650&propertyTax=0&homeInsurance=0&hoaFees=0&carPayments=1070&studentLoans=275&creditCardMinimums=125&personalLoans=0&childSupport=0&otherDebts=0'
    );

    for (const [href, inputs] of [
      [DTI_TODAY_HREF, DTI_TODAY_INPUTS],
      [DTI_EXTRA_200_HREF, DTI_EXTRA_200_INPUTS],
      [DTI_EXTRA_600_HREF, DTI_EXTRA_600_INPUTS],
    ] as const) {
      const url = new URL(href, 'https://dett.io');
      expect(url.pathname).toBe('/calculators/dti');
      for (const key of dtiKeys) {
        expect(url.searchParams.get(key)).toBe(String(inputs[key as keyof typeof inputs]));
      }
    }
  });

  it('matches calculatePayoff, calculateDTI, and the worked budget figures', () => {
    const extra200 = calculatePayoff(EXAMPLE_PAYOFF_INPUTS);
    expect(EXTRA_200_RESULT.details).toEqual(extra200.details);
    expect(REGULAR_PAYMENT).toBe(469.59);
    expect(REGULAR_PAYMENT_ROUNDED).toBe(470);
    expect(REGULAR_MONTHS).toBe(60);
    expect(REGULAR_TOTAL_INTEREST).toBe(4175.25);

    expect(EXTRA_200_MONTHS).toBe(40);
    expect(EXTRA_200_MONTHS_SAVED).toBe(20);
    expect(EXTRA_200_INTEREST_SAVED).toBe(1419.58);
    expect(EXTRA_200_PREPAY_PORTFOLIO).toBe(14191.77);
    expect(EXTRA_200_INVEST_PORTFOLIO).toBe(14318.58);
    expect(EXTRA_200_INVEST_AHEAD).toBe(126.81);

    expect(EXTRA_600_RESULT.details.monthsWithExtra).toBe(24);
    expect(EXTRA_600_MONTHS).toBe(24);
    expect(EXTRA_600_INTEREST_SAVED).toBe(2517.36);
    expect(EXTRA_600_INVEST_AHEAD).toBe(231.96);

    expect(RETURN_5_RESULT.details.netWorthDifference).toBe(-364.36);
    expect(RETURN_5_PREPAY_AHEAD).toBe(364.36);
    expect(RATE_75_RESULT.details.netWorthDifference).toBe(-128.48);
    expect(RATE_75_PREPAY_AHEAD).toBe(128.48);

    expect(EXAMPLE_LOAN_AMOUNT).toBe(24000);
    expect(EXAMPLE_RATE).toBe(6.5);
    expect(EXAMPLE_TERM_YEARS).toBe(5);
    expect(EXAMPLE_EXTRA_MONTHLY).toBe(200);
    expect(EXAMPLE_INVEST_RETURN).toBe(7);
    expect(EXAMPLE_RATE_HIGH).toBe(7.5);

    expect(TODAY_BUDGET.otherDebts).toBeCloseTo(869.59, 2);
    expect(TODAY_BUDGET.totalDebts).toBeCloseTo(2519.59, 2);
    expect(TODAY_BUDGET.share).toBe(31.5);
    expect(TODAY_BUDGET.fitsPlanningLine).toBe(true);

    expect(EXTRA_200_BUDGET.otherDebts).toBeCloseTo(1069.59, 2);
    expect(EXTRA_200_BUDGET.totalDebts).toBeCloseTo(2719.59, 2);
    expect(EXTRA_200_BUDGET.share).toBe(34);
    expect(EXTRA_200_BUDGET.fitsPlanningLine).toBe(true);

    expect(EXTRA_600_BUDGET.otherDebts).toBeCloseTo(1469.59, 2);
    expect(EXTRA_600_BUDGET.totalDebts).toBeCloseTo(3119.59, 2);
    expect(EXTRA_600_BUDGET.share).toBe(39);
    expect(EXTRA_600_BUDGET.fitsPlanningLine).toBe(false);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);

    expect(DTI_TODAY_RESULT.details.backEndDTI).toBe(calculateDTI(DTI_TODAY_INPUTS).details.backEndDTI);
    expect(DTI_TODAY_RESULT.details.backEndDTI).toBe(31.5);
    expect(DTI_EXTRA_200_RESULT.details.backEndDTI).toBe(34);
    expect(DTI_EXTRA_600_RESULT.details.backEndDTI).toBe(39);
  });

  it('registers the guide, the sitemap URL, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE);
    expect(guide?.title.toLowerCase()).not.toContain('best');
    expect(guide?.description).toBe(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION);
    expect(guide?.category).toBe('decision');
    expect(guide?.readTime).toBe('8 min');
    expect(guide?.datePublished).toBe(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-18');
    expect(guide?.calculators.map((item) => item.href)).toEqual([
      EXAMPLE_PAYOFF_HREF,
      DTI_TODAY_HREF,
      DTI_EXTRA_200_HREF,
      DTI_EXTRA_600_HREF,
    ]);
    expect(guide?.video).toEqual({
      muxPlaybackId: '601J8s9rYLXJ9eGDQ1QVfeNT9bQU1sRvXxTshs3ZJwOU',
      title: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE,
      description: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION,
      durationSeconds: 29,
      uploadDate: '2026-12-18',
    });
    expect(guideFaqs[CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG]).toEqual(carLoanPayoffOrInvestGuideFaqs);
    expect(guideFaqs[CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL).toBe('December 18, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('CarLoanPayoffOrInvest');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(
      sitemap().some((entry) => entry.url === 'https://dett.io/guides/pay-off-car-loan-early-or-invest')
    ).toBe(true);
    expect(readRepo('public/llms.txt')).toContain(
      '- [Pay Off Car Loan Early or Invest](https://dett.io/guides/pay-off-car-loan-early-or-invest): Compare paying extra on a car loan with investing that money on one labeled example, with the bigger payment checked against income and monthly debts'
    );

    const clozable = new URL(
      getClozableUrl({ placement: 'guide', calculatorSlug: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG })
    );
    expect(clozable.searchParams.get('utm_content')).toBe(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG);

    const answers = carLoanPayoffOrInvestGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('34.0%');
    expect(answers).toContain('39.0%');
    expect(answers).toContain('31.5%');
    expect(answers).toContain('does not fit this example budget');
    expect(answers).toContain('does not pick a winner for every household');
  });

  it('cites only the CFPB and Investor.gov pages named for this guide', () => {
    const allowed = ['consumerfinance.gov', 'investor.gov'];
    expect(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES).toHaveLength(5);
    for (const source of CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and a budget-blind winner', () => {
    const copy = [
      readRepo('lib/guides/CarLoanPayoffOrInvest.tsx'),
      readRepo('lib/guides/carLoanPayoffOrInvestGuideExample.ts'),
    ].join('\n');
    const prose = copy.replace(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION, '');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guaranteed return/i);
    expect(copy).not.toMatch(/qualif/i);
    expect(copy).not.toMatch(/homeloanagents/i);
    expect(prose).not.toMatch(/\$\d/);
    expect(copy).toContain('Last reviewed {CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('Example household (illustrative, not a quote)');
    expect(copy).toContain('not guaranteed');
    expect(copy).toContain('does not fit this example budget');
    expect(copy).toContain('/guides/pay-extra-mortgage-or-invest');
    expect(copy).toContain('/guides/debt-avalanche-vs-snowball');
    expect(copy).toContain('/guides/balance-transfer-vs-personal-loan');
    expect(copy).toContain('/guides/car-student-loans-house-affordability');
    expect(copy).toContain('/calculators/payoff');
    expect(copy).toContain('/calculators/dti');
    expect(copy).toContain('fixed-rate, fully amortizing loan math');
    expect(CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE.toLowerCase()).not.toContain('best');
  });
});
