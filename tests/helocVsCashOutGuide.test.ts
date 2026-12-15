import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateCashOutRefi } from '../lib/calculators/cashOutRefi';
import { monthlyPayment, remainingBalance } from '../lib/calculators/mortgageMath';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  CALCULATOR_BLENDED_RATE,
  CALCULATOR_CASH_OUT_INTEREST,
  CALCULATOR_CASH_OUT_PAYMENT,
  CALCULATOR_CURRENT_INTEREST,
  CALCULATOR_CURRENT_PAYMENT,
  CALCULATOR_IMPLIED_CASH_COST,
  CALCULATOR_INTEREST_INCREASE,
  CALCULATOR_KEEP_PLUS_EQUITY_INTEREST,
  CALCULATOR_KEEP_PLUS_EQUITY_PAYMENT,
  CALCULATOR_NEW_LOAN_AMOUNT,
  CALCULATOR_NEW_LTV,
  CASH_OUT_BALANCE_AFTER_10_YEARS,
  CASH_OUT_BUDGET,
  CASH_OUT_LOAN_AMOUNT,
  CASH_OUT_PAYMENT,
  CASH_OUT_TOTAL_PAID,
  CASH_OUT_VS_COMBINED,
  CASH_OUT_VS_CURRENT,
  COMBINED_PAYMENT,
  CURRENT_BALANCE_AFTER_10_YEARS,
  CURRENT_PAYMENT,
  CURRENT_TOTAL_PAID,
  DTI_CASH_OUT_HREF,
  DTI_EQUITY_HREF,
  DTI_TODAY_HREF,
  EQUITY_BUDGET,
  EQUITY_LOAN_PAYMENT,
  EQUITY_VS_CARD_MINIMUMS,
  EXAMPLE_CASH_OUT_HREF,
  EXAMPLE_INPUTS,
  EXAMPLE_INPUT_KEYS,
  HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION,
  HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO,
  HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL,
  HELOC_VS_CASH_OUT_GUIDE_SLUG,
  HELOC_VS_CASH_OUT_GUIDE_SOURCES,
  HELOC_VS_CASH_OUT_GUIDE_TITLE,
  KEEP_PLUS_EQUITY_SAVINGS,
  KEEP_PLUS_EQUITY_TOTAL_PAID,
  STRESS_BUDGET,
  STRESS_PAYMENT,
  TODAY_BUDGET,
  TOTAL_DEBT_SHARE_LINE,
  helocVsCashOutGuideFaqs,
} from '../lib/guides/helocVsCashOutGuideExample';
import sitemap from '../app/sitemap';
import { staticPageLastUpdated } from '../lib/seo/contentDates';

const root = path.resolve(__dirname, '..');

function readRepo(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function stateKeys(source: string, typeName: string): string[] {
  const match = source.match(new RegExp(`useState<${typeName}>\\(\\{([\\s\\S]*?)\\}\\)`));
  expect(match).toBeTruthy();
  return [...match![1].matchAll(/(\w+):/g)].map((item) => item[1]);
}

describe('HELOC vs cash-out refinance', () => {
  it('does not change the cash-out calculator defaults and prefills every field', () => {
    const page = readRepo('app/calculators/cash-out-refi/page.tsx');
    expect(page).toContain('currentBalance: 280000');
    expect(page).toContain('currentRate: 4.5');
    expect(page).toContain('cashOutAmount: 50000');
    expect(page).toContain('newRate: DEFAULT_RATES.thirtyYearFixed');
    expect(page).toContain('alternativeRate: 10');
    expect(page).toContain('helperText="HELOC or personal loan rate"');

    const keys = stateKeys(page, 'CashOutRefinanceInputs');
    expect(keys).toEqual(EXAMPLE_INPUT_KEYS);

    const url = new URL(EXAMPLE_CASH_OUT_HREF, 'https://dett.io');
    expect(url.pathname).toBe('/calculators/cash-out-refi');
    expect([...url.searchParams.keys()]).toEqual(keys);
    expect(url.search).toBe(
      '?currentBalance=300000&currentRate=3.25&yearsRemaining=25&homeValue=500000&cashOutAmount=40000&newRate=6.75&newTerm=30&closingCosts=6000&alternativeRate=8'
    );
    expect(url.searchParams.get('newRate')).toBe('6.75');
  });

  it('builds the three DTI checks from the rounded example payments', () => {
    expect(DTI_TODAY_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=9000&mortgagePayment=1462&propertyTax=6000&homeInsurance=1800&hoaFees=0&carPayments=450&studentLoans=150&creditCardMinimums=900'
    );
    expect(DTI_CASH_OUT_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=9000&mortgagePayment=2244&propertyTax=6000&homeInsurance=1800&hoaFees=0&carPayments=450&studentLoans=150&creditCardMinimums=0'
    );
    expect(DTI_EQUITY_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=9000&mortgagePayment=1462&propertyTax=6000&homeInsurance=1800&hoaFees=0&carPayments=450&studentLoans=150&creditCardMinimums=0&personalLoans=485'
    );
  });

  it('matches calculateCashOutRefi and the worked budget figures', () => {
    const result = calculateCashOutRefi(EXAMPLE_INPUTS);
    expect(CALCULATOR_CURRENT_PAYMENT).toBe(result.details.currentPayment);
    expect(CALCULATOR_CASH_OUT_PAYMENT).toBe(result.details.newPayment);
    expect(CALCULATOR_NEW_LOAN_AMOUNT).toBe(result.details.newLoanAmount);
    expect(CALCULATOR_NEW_LTV).toBe(result.details.newLTV);
    expect(CALCULATOR_INTEREST_INCREASE).toBe(result.details.totalInterestIncrease);
    expect(CALCULATOR_BLENDED_RATE).toBe(result.details.blendedKeepRate);
    expect(CALCULATOR_IMPLIED_CASH_COST).toBe(result.details.impliedCashCostIrr);

    expect(CURRENT_PAYMENT).toBeCloseTo(1461.95, 2);
    expect(CASH_OUT_PAYMENT).toBeCloseTo(2244.15, 2);
    expect(EQUITY_LOAN_PAYMENT).toBeCloseTo(485.31, 2);
    expect(COMBINED_PAYMENT).toBeCloseTo(1947.26, 2);
    expect(Math.round(CURRENT_PAYMENT)).toBe(1462);
    expect(Math.round(CASH_OUT_PAYMENT)).toBe(2244);
    expect(Math.round(EQUITY_LOAN_PAYMENT)).toBe(485);
    expect(Math.round(COMBINED_PAYMENT)).toBe(1947);
    expect(CASH_OUT_LOAN_AMOUNT).toBe(346000);
    expect(CALCULATOR_CURRENT_PAYMENT).toBe(1462);
    expect(CALCULATOR_CASH_OUT_PAYMENT).toBe(2244);
    expect(CALCULATOR_KEEP_PLUS_EQUITY_PAYMENT).toBe(1947);
    expect(CALCULATOR_NEW_LOAN_AMOUNT).toBe(346000);
    expect(CALCULATOR_NEW_LTV).toBe(69);

    expect(Math.round(CURRENT_TOTAL_PAID)).toBe(438585);
    expect(Math.round(CASH_OUT_TOTAL_PAID)).toBe(807894);
    expect(Math.round(KEEP_PLUS_EQUITY_TOTAL_PAID)).toBe(496822);
    expect(CALCULATOR_CURRENT_INTEREST).toBe(138585);
    expect(CALCULATOR_CASH_OUT_INTEREST).toBe(461894);
    expect(CALCULATOR_KEEP_PLUS_EQUITY_INTEREST).toBe(156822);
    expect(CALCULATOR_INTEREST_INCREASE).toBe(323309);
    expect(Math.round(KEEP_PLUS_EQUITY_SAVINGS)).toBe(311072);
    expect(CALCULATOR_BLENDED_RATE).toBe(3.81);
    expect(CALCULATOR_IMPLIED_CASH_COST).toBe(23.53);

    expect(Math.round(CASH_OUT_VS_CURRENT)).toBe(782);
    expect(Math.round(CASH_OUT_VS_COMBINED)).toBe(297);
    expect(Math.round(EQUITY_VS_CARD_MINIMUMS)).toBe(415);

    expect(Math.round(CURRENT_BALANCE_AFTER_10_YEARS)).toBe(208057);
    expect(Math.round(CASH_OUT_BALANCE_AFTER_10_YEARS)).toBe(295141);
    expect(CURRENT_BALANCE_AFTER_10_YEARS).toBeCloseTo(
      remainingBalance(300000, 3.25, 300, 120),
      2
    );
    expect(CASH_OUT_PAYMENT).toBeCloseTo(monthlyPayment(346000, 6.75, 360), 6);

    expect(TODAY_BUDGET.share).toBe(40.1);
    expect(TODAY_BUDGET.housingShare).toBe(23.5);
    expect(TODAY_BUDGET.fitsPlanningLine).toBe(false);
    expect(Math.round(TODAY_BUDGET.totalDebts)).toBe(3612);
    expect(Math.round(TODAY_BUDGET.left)).toBe(5388);

    expect(CASH_OUT_BUDGET.share).toBe(38.8);
    expect(CASH_OUT_BUDGET.housingShare).toBe(32.2);
    expect(CASH_OUT_BUDGET.fitsPlanningLine).toBe(false);
    expect(Math.round(CASH_OUT_BUDGET.totalDebts)).toBe(3494);
    expect(Math.round(CASH_OUT_BUDGET.left)).toBe(5506);

    expect(EQUITY_BUDGET.share).toBe(35.5);
    expect(EQUITY_BUDGET.fitsPlanningLine).toBe(true);
    expect(Math.round(EQUITY_BUDGET.totalDebts)).toBe(3197);
    expect(Math.round(EQUITY_BUDGET.left)).toBe(5803);

    expect(STRESS_PAYMENT).toBeCloseTo(528.6, 2);
    expect(STRESS_BUDGET.share).toBe(36);
    expect(STRESS_BUDGET.totalDebts).toBeCloseTo(3240.55, 2);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);
    expect(CASH_OUT_BUDGET.fitsPlanningLine).toBe(false);
    expect(EQUITY_BUDGET.fitsPlanningLine).toBe(true);
  });

  it('registers the guide, the sitemap URL, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === HELOC_VS_CASH_OUT_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe(HELOC_VS_CASH_OUT_GUIDE_TITLE);
    expect(guide?.title.toLowerCase()).not.toContain('best');
    expect(guide?.description).toBe(HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION);
    expect(guide?.category).toBe('decision');
    expect(guide?.readTime).toBe('8 min');
    expect(guide?.datePublished).toBe(HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-15');
    expect(guide?.calculators.map((item) => item.href)).toEqual([
      EXAMPLE_CASH_OUT_HREF,
      DTI_TODAY_HREF,
      DTI_CASH_OUT_HREF,
      DTI_EQUITY_HREF,
    ]);
    expect(guide?.video).toEqual({
      muxPlaybackId: 'jALwNaOIXX2ECDUgxYXLny6D2fVO5j6PURGSuqOIlhQ',
      title: HELOC_VS_CASH_OUT_GUIDE_TITLE,
      description: HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION,
      durationSeconds: 29,
      uploadDate: '2026-12-15',
    });
    expect(guideFaqs[HELOC_VS_CASH_OUT_GUIDE_SLUG]).toEqual(helocVsCashOutGuideFaqs);
    expect(guideFaqs[HELOC_VS_CASH_OUT_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL).toBe('December 15, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('HelocVsCashOutRefinance');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(sitemap().some((entry) => entry.url === 'https://dett.io/guides/heloc-vs-cash-out-refinance')).toBe(
      true
    );
    expect(readRepo('public/llms.txt')).toContain(
      '- [HELOC vs Cash-Out Refinance](https://dett.io/guides/heloc-vs-cash-out-refinance): Compare a HELOC or home equity loan with a cash-out refinance on one labeled example, with payments checked against income and monthly debts'
    );

    const clozable = new URL(getClozableUrl({ placement: 'guide', calculatorSlug: HELOC_VS_CASH_OUT_GUIDE_SLUG }));
    expect(clozable.searchParams.get('utm_content')).toBe(HELOC_VS_CASH_OUT_GUIDE_SLUG);

    const answers = helocVsCashOutGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('38.8%');
    expect(answers).toContain('35.5%');
    expect(answers).toContain('40.1%');
    expect(answers).toContain('as a HELOC quote');
    expect(answers).toContain('cash-out refinance is not');
  });

  it('cites only the CFPB, Federal Reserve, and Fannie Mae pages named for this guide', () => {
    const allowed = ['consumerfinance.gov', 'federalreserve.gov', 'fanniemae.com'];
    expect(HELOC_VS_CASH_OUT_GUIDE_SOURCES).toHaveLength(4);
    for (const source of HELOC_VS_CASH_OUT_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and rate promises', () => {
    const copy = [
      readRepo('lib/guides/HelocVsCashOutRefinance.tsx'),
      readRepo('lib/guides/helocVsCashOutGuideExample.ts'),
    ].join('\n');
    const prose = copy.replace(HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION, '');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guarantee/i);
    expect(copy).not.toMatch(/qualif/i);
    expect(copy).not.toMatch(/homeloanagents/i);
    expect(prose).not.toMatch(/\$\d/);
    expect(copy).toContain('Last reviewed {HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('Example household (illustrative, not a quote)');
    expect(copy).toContain('Do not read {formatCurrency(EQUITY_LOAN_PAYMENT)} as a HELOC quote.');
    expect(copy).toContain('/guides/cash-out-refinance-pay-credit-card-debt');
    expect(copy).toContain('/guides/should-i-refinance');
    expect(copy).toContain('/guides/balance-transfer-vs-personal-loan');
    expect(copy).toContain('/learn/equity');
    expect(copy).toContain('/calculators/cash-out-refi');
    expect(copy).toContain('the cash-out refinance is not');
    expect(copy).toContain('educational estimate, not an APR');
    expect(HELOC_VS_CASH_OUT_GUIDE_TITLE.toLowerCase()).not.toContain('best');
  });
});
