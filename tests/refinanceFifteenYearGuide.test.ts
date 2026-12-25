import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateDTI } from '../lib/calculators/dti';
import { calculatePayoff } from '../lib/calculators/payoff';
import { calculateRefinance } from '../lib/calculators/refinance';
import { monthlyPayment } from '../lib/calculators/mortgageMath';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  CURRENT_PI,
  CURRENT_PI_ROUNDED,
  DTI_CURRENT_HREF,
  DTI_CURRENT_INPUTS,
  DTI_CURRENT_RESULT,
  DTI_FIFTEEN_HREF,
  DTI_FIFTEEN_INPUTS,
  DTI_FIFTEEN_RESULT,
  EXAMPLE_BALANCE,
  EXAMPLE_CLOSING_COSTS,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS,
  EXAMPLE_EXTRA_MONTHLY,
  EXAMPLE_MATCH_FIFTEEN_EXTRA,
  EXAMPLE_NEW_LOAN_AMOUNT,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM_MONTHS,
  EXAMPLE_PAYOFF_HREF,
  EXAMPLE_PAYOFF_INPUT_KEYS,
  EXAMPLE_PAYOFF_INPUTS,
  EXAMPLE_REFINANCE_HREF,
  EXAMPLE_REFINANCE_INPUT_KEYS,
  EXAMPLE_REFINANCE_INPUTS,
  EXTRA_BALANCE_AT_YEAR_15,
  EXTRA_INTEREST_SAVED,
  EXTRA_INTEREST_SAVED_ROUNDED,
  EXTRA_MONTHS,
  EXTRA_ROW,
  EXTRA_TOTAL_PAID_ROUNDED,
  EXTRA_YEARS_SAVED,
  FIFTEEN_ROW,
  KEEP_BALANCE_AT_YEAR_15,
  KEEP_INTEREST_ROUNDED,
  KEEP_MONTHS,
  KEEP_ROW,
  KEEP_TOTAL_PAID_ROUNDED,
  MATCH_FIFTEEN_SIM,
  NEW_PI,
  NEW_PI_ROUNDED,
  PAYOFF_RESULT,
  REFI_BREAK_EVEN_MONTHS,
  REFI_CURRENT_TOTAL_PAID,
  REFI_INTEREST_SAVINGS,
  REFI_NEW_PAYMENT,
  REFI_NEW_TOTAL_PAID,
  REFI_PAYMENT_INCREASE,
  REFI_TOTAL_PAID_ROUNDED,
  REFI_TOTAL_SAVINGS,
  REFI_TOTAL_SAVINGS_ROUNDED,
  REFI_VERDICT,
  REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION,
  REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO,
  REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL,
  REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG,
  REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES,
  REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE,
  REFINANCE_RESULT,
  TOTAL_DEBT_SHARE_LINE,
  refinanceFifteenYearGuideFaqs,
} from '../lib/guides/refinanceFifteenYearGuideExample';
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

describe('should i refinance to a 15-year mortgage', () => {
  it('does not change the refinance, payoff, or DTI calculator defaults and prefills the example fields', () => {
    const refinancePage = readRepo('app/calculators/refinance/page.tsx');
    expect(refinancePage).toContain('currentBalance: 320000');
    expect(refinancePage).toContain('newTerm: 30');
    expect(refinancePage).toContain('closingCosts: 8000');

    const refinanceKeys = stateKeys(refinancePage, 'RefinanceInputs');
    expect(refinanceKeys).toEqual(EXAMPLE_REFINANCE_INPUT_KEYS);

    expect(EXAMPLE_REFINANCE_HREF).toBe(
      '/calculators/refinance?currentBalance=310000&currentRate=6.75&currentMonthlyPayment=2081.96&yearsRemaining=27&newRate=6&newTerm=15&closingCosts=6000'
    );
    const refinanceUrl = new URL(EXAMPLE_REFINANCE_HREF, 'https://dett.io');
    expect(refinanceUrl.pathname).toBe('/calculators/refinance');
    expect([...refinanceUrl.searchParams.keys()]).toEqual(refinanceKeys);
    expect(refinanceUrl.searchParams.get('currentBalance')).toBe('310000');
    expect(refinanceUrl.searchParams.get('currentRate')).toBe('6.75');
    expect(refinanceUrl.searchParams.get('currentMonthlyPayment')).toBe('2081.96');
    expect(refinanceUrl.searchParams.get('yearsRemaining')).toBe('27');
    expect(refinanceUrl.searchParams.get('newRate')).toBe('6');
    expect(refinanceUrl.searchParams.get('newTerm')).toBe('15');
    expect(refinanceUrl.searchParams.get('closingCosts')).toBe('6000');

    const payoffPage = readRepo('app/calculators/payoff/page.tsx');
    expect(payoffPage).toContain('loanAmount: 360000');
    expect(payoffPage).toContain('extraMonthlyPayment: 300');
    expect(payoffPage).toContain('loanTerm: 30');

    expect(EXAMPLE_PAYOFF_HREF).toBe(
      '/calculators/payoff?loanAmount=310000&interestRate=6.75&loanTerm=27&extraMonthlyPayment=585&extraAnnualPayment=0&lumpSumAmount=0&lumpSumYear=0&investmentReturn=7'
    );
    const payoffUrl = new URL(EXAMPLE_PAYOFF_HREF, 'https://dett.io');
    expect(payoffUrl.pathname).toBe('/calculators/payoff');
    for (const key of EXAMPLE_PAYOFF_INPUT_KEYS) {
      expect(payoffUrl.searchParams.get(key)).toBe(
        String(EXAMPLE_PAYOFF_INPUTS[key as keyof typeof EXAMPLE_PAYOFF_INPUTS])
      );
    }
    expect(payoffUrl.searchParams.get('extraMonthlyPayment')).toBe('585');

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

    expect(DTI_CURRENT_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=9800&mortgagePayment=2082&propertyTax=4800&homeInsurance=1800&hoaFees=0&carPayments=450&studentLoans=200&creditCardMinimums=0&personalLoans=0&childSupport=0&otherDebts=0'
    );
    expect(DTI_FIFTEEN_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=9800&mortgagePayment=2667&propertyTax=4800&homeInsurance=1800&hoaFees=0&carPayments=450&studentLoans=200&creditCardMinimums=0&personalLoans=0&childSupport=0&otherDebts=0'
    );

    for (const [href, inputs] of [
      [DTI_CURRENT_HREF, DTI_CURRENT_INPUTS],
      [DTI_FIFTEEN_HREF, DTI_FIFTEEN_INPUTS],
    ] as const) {
      const url = new URL(href, 'https://dett.io');
      expect(url.pathname).toBe('/calculators/dti');
      for (const key of dtiKeys) {
        expect(url.searchParams.get(key)).toBe(String(inputs[key as keyof typeof inputs]));
      }
    }
  });

  it('matches calculateRefinance, calculatePayoff, monthlyPayment, calculateDTI, and the worked figures', () => {
    expect(CURRENT_PI).toBe(monthlyPayment(EXAMPLE_BALANCE, EXAMPLE_CURRENT_RATE, EXAMPLE_CURRENT_TERM_MONTHS));
    expect(NEW_PI).toBe(monthlyPayment(EXAMPLE_NEW_LOAN_AMOUNT, EXAMPLE_NEW_RATE, EXAMPLE_NEW_TERM_MONTHS));
    expect(CURRENT_PI).toBeCloseTo(2081.96, 2);
    expect(NEW_PI).toBeCloseTo(2666.59, 2);
    expect(CURRENT_PI_ROUNDED).toBe(2082);
    expect(NEW_PI_ROUNDED).toBe(2667);
    expect(EXAMPLE_EXTRA_MONTHLY).toBe(585);

    const refinance = calculateRefinance(EXAMPLE_REFINANCE_INPUTS);
    expect(REFI_NEW_PAYMENT).toBe(refinance.details.newMonthlyPayment);
    expect(REFI_PAYMENT_INCREASE).toBe(584.63);
    expect(REFI_CURRENT_TOTAL_PAID).toBeCloseTo(674555.04, 2);
    expect(REFI_NEW_TOTAL_PAID).toBeCloseTo(479985.76, 2);
    expect(KEEP_TOTAL_PAID_ROUNDED).toBe(674555);
    expect(REFI_TOTAL_PAID_ROUNDED).toBe(479986);
    expect(REFI_TOTAL_SAVINGS).toBeCloseTo(194569.28, 2);
    expect(REFI_TOTAL_SAVINGS_ROUNDED).toBe(194569);
    expect(REFI_INTEREST_SAVINGS).toBeCloseTo(200569.28, 2);
    expect(REFI_VERDICT).toBe('higher-payment-lower-cost');
    expect(REFI_BREAK_EVEN_MONTHS).toBe(0);
    expect(REFINANCE_RESULT.details.verdict).toBe('higher-payment-lower-cost');
    expect(EXAMPLE_CLOSING_COSTS).toBe(6000);
    expect(EXAMPLE_NEW_LOAN_AMOUNT).toBe(316000);

    const payoff = calculatePayoff(EXAMPLE_PAYOFF_INPUTS);
    expect(EXTRA_MONTHS).toBe(payoff.details.monthsWithExtra);
    expect(EXTRA_MONTHS).toBe(190);
    expect(KEEP_MONTHS).toBe(324);
    expect(EXTRA_INTEREST_SAVED).toBeCloseTo(170170.82, 2);
    expect(EXTRA_INTEREST_SAVED_ROUNDED).toBe(170171);
    expect(EXTRA_YEARS_SAVED).toBe(11.17);
    expect(EXTRA_TOTAL_PAID_ROUNDED).toBe(504385);
    expect(KEEP_INTEREST_ROUNDED).toBe(364556);
    expect(EXTRA_BALANCE_AT_YEAR_15).toBe(23652);
    expect(KEEP_BALANCE_AT_YEAR_15).toBe(205099);
    expect(PAYOFF_RESULT.details.interestSaved).toBe(payoff.details.interestSaved);

    expect(EXAMPLE_MATCH_FIFTEEN_EXTRA).toBe(665);
    expect(MATCH_FIFTEEN_SIM.payoffMonths).toBe(180);

    expect(KEEP_ROW.housing).toBe(2632);
    expect(FIFTEEN_ROW.housing).toBe(3217);
    expect(EXTRA_ROW.housing).toBe(3217);
    expect(KEEP_ROW.backEnd).toBe(33.5);
    expect(FIFTEEN_ROW.backEnd).toBe(39.5);
    expect(EXTRA_ROW.backEnd).toBe(39.5);
    expect(KEEP_ROW.frontEnd).toBe(26.9);
    expect(FIFTEEN_ROW.frontEnd).toBe(32.8);
    expect(KEEP_ROW.totalDebts).toBe(3282);
    expect(FIFTEEN_ROW.totalDebts).toBe(3867);
    expect(KEEP_ROW.fitsTotalDebtLine).toBe(true);
    expect(FIFTEEN_ROW.fitsTotalDebtLine).toBe(false);
    expect(EXTRA_ROW.fitsTotalDebtLine).toBe(false);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);

    expect(DTI_CURRENT_RESULT.details.backEndDTI).toBe(calculateDTI(DTI_CURRENT_INPUTS).details.backEndDTI);
    expect(DTI_FIFTEEN_RESULT.details.housingCosts).toBe(3217);
    expect(DTI_FIFTEEN_RESULT.details.backEndDTI).toBe(39.5);
    expect(DTI_FIFTEEN_RESULT.details.backEndRating).toBe('Acceptable');
  });

  it('registers the guide, the sitemap URL, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe(REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE);
    expect(guide?.title.toLowerCase()).not.toContain('best');
    expect(guide?.description).toBe(REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION);
    expect(guide?.category).toBe('decision');
    expect(guide?.readTime).toBe('8 min');
    expect(guide?.datePublished).toBe(REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-25');
    expect(guide?.calculators.map((item) => item.href)).toEqual([
      EXAMPLE_REFINANCE_HREF,
      EXAMPLE_PAYOFF_HREF,
      DTI_CURRENT_HREF,
      DTI_FIFTEEN_HREF,
    ]);
    expect(guide?.video).toEqual({
      muxPlaybackId: 'RiqcLWJpRAu6K101fLhm00lJqFklSg4MEFZpfls01kJJHs',
      title: REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE,
      description: REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION,
      durationSeconds: 30,
      uploadDate: '2026-12-25',
    });
    expect(guideFaqs[REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG]).toEqual(refinanceFifteenYearGuideFaqs);
    expect(guideFaqs[REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL).toBe('December 25, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('ShouldIRefinanceToAFifteenYearMortgage');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(
      sitemap().some((entry) => entry.url === 'https://dett.io/guides/should-i-refinance-to-a-15-year-mortgage')
    ).toBe(true);
    expect(readRepo('public/llms.txt')).toContain(
      '- [Should I Refinance to a 15-Year Mortgage?](https://dett.io/guides/should-i-refinance-to-a-15-year-mortgage): Compare refinancing a 30-year mortgage into a 15-year loan with keeping the current loan and paying extra, on one labeled example, with the higher payment checked against income and monthly debts'
    );

    const clozable = new URL(
      getClozableUrl({ placement: 'guide', calculatorSlug: REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG })
    );
    expect(clozable.searchParams.get('utm_content')).toBe(REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG);

    const answers = refinanceFifteenYearGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('33.5%');
    expect(answers).toContain('39.5%');
    expect(answers).toContain('does not fit this example budget');
    expect(answers).toContain('LEAST INTEREST');
    expect(answers).toContain('compares interest only');
  });

  it('cites only the CFPB and Fannie Mae pages named for this guide', () => {
    const allowed = ['fanniemae.com', 'consumerfinance.gov'];
    expect(REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES).toHaveLength(3);
    for (const source of REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and a budget-blind winner', () => {
    const copy = [
      readRepo('lib/guides/ShouldIRefinanceToAFifteenYearMortgage.tsx'),
      readRepo('lib/guides/refinanceFifteenYearGuideExample.ts'),
    ].join('\n');
    const prose = copy.replace(REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION, '');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/homeloanagents/i);
    expect(prose).not.toMatch(/\$\d/);
    expect(copy).toContain('Last reviewed {REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('Example household (illustrative, not a quote)');
    expect(copy).toContain('does not fit this example budget');
    expect(copy).toContain('LEAST INTEREST');
    expect(copy).toContain('That label compares interest only');
    expect(copy).toContain('no payment-based break-even');
    expect(copy).toContain('/guides/should-i-refinance');
    expect(copy).toContain('/guides/pay-extra-mortgage-or-invest');
    expect(copy).toContain('/guides/what-are-closing-costs');
    expect(copy).toContain('/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house');
    expect(copy).toContain('/guides/why-is-most-of-my-mortgage-payment-going-to-interest');
    expect(copy).toContain('/calculators/refinance');
    expect(copy).toContain('/calculators/payoff');
    expect(copy).toContain('/calculators/dti');
    expect(REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE.toLowerCase()).not.toContain('best');
  });
});
