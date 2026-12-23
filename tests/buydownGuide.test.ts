import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateDTI } from '../lib/calculators/dti';
import { calculateLoanTimeline } from '../lib/calculators/loanTimeline';
import { monthlyPayment } from '../lib/calculators/mortgageMath';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  BUYDOWN_COST,
  BUYDOWN_GUIDE_DESCRIPTION,
  BUYDOWN_GUIDE_REVIEWED_ISO,
  BUYDOWN_GUIDE_REVIEWED_LABEL,
  BUYDOWN_GUIDE_SLUG,
  BUYDOWN_GUIDE_SOURCES,
  BUYDOWN_GUIDE_TITLE,
  CALCULATOR_BUYDOWN_COST,
  CALCULATOR_MAX_PAYMENT_DURING_HOLD,
  CALCULATOR_YEAR1_BACK_END,
  CALCULATOR_YEAR1_BAND,
  CALCULATOR_YEAR1_HOUSING,
  DTI_POINTS_INPUTS,
  DTI_POINTS_RESULT,
  DTI_YEAR1_HREF,
  DTI_YEAR1_INPUTS,
  DTI_YEAR1_RESULT,
  DTI_YEAR2_HREF,
  DTI_YEAR2_INPUTS,
  DTI_YEAR2_RESULT,
  DTI_YEAR3_HREF,
  DTI_YEAR3_INPUTS,
  DTI_YEAR3_RESULT,
  EXAMPLE_FIVE_YEAR_HREF,
  EXAMPLE_INPUTS,
  EXAMPLE_INPUT_KEYS,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_NOTE_RATE,
  EXAMPLE_STAY_YEARS,
  EXAMPLE_TIMELINE_HREF,
  EXAMPLE_YEAR1_RATE,
  EXAMPLE_YEAR2_RATE,
  FIVE_YEAR_BUYDOWN,
  FIVE_YEAR_PAR,
  FIVE_YEAR_POINTS,
  POINTS_BACK_END,
  POINTS_HOUSING,
  SEVEN_YEAR_BUYDOWN,
  SEVEN_YEAR_PAR,
  SEVEN_YEAR_POINTS,
  TOTAL_DEBT_SHARE_LINE,
  YEAR1_PI,
  YEAR1_PI_ROUNDED,
  YEAR1_ROW,
  YEAR2_PI,
  YEAR2_PI_ROUNDED,
  YEAR2_ROW,
  YEAR3_PI,
  YEAR3_PI_ROUNDED,
  YEAR3_ROW,
  buydownGuideFaqs,
} from '../lib/guides/buydownGuideExample';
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

describe('is a 2-1 buydown worth it', () => {
  it('does not change the loan-timeline calculator defaults and prefills the example fields', () => {
    const page = readRepo('app/calculators/loan-timeline/page.tsx');
    expect(page).toContain('loanAmount: 360000');
    expect(page).toContain('expectedYearsInHome: 7');
    expect(page).toContain("buydownType: 'none'");
    expect(page).toContain('monthlyGrossIncome: 0');
    expect(page).toContain('otherMonthlyDebts: 0');

    const keys = stateKeys(page, 'LoanTimelineInputs');
    expect(keys).toEqual(EXAMPLE_INPUT_KEYS);

    const url = new URL(EXAMPLE_TIMELINE_HREF, 'https://dett.io');
    expect(url.pathname).toBe('/calculators/loan-timeline');
    expect([...url.searchParams.keys()]).toEqual(keys);
    expect(url.searchParams.get('loanAmount')).toBe('320000');
    expect(url.searchParams.get('loanTerm')).toBe('30');
    expect(url.searchParams.get('expectedYearsInHome')).toBe('7');
    expect(url.searchParams.get('parRate')).toBe('6.75');
    expect(url.searchParams.get('pointsRate')).toBe('6.25');
    expect(url.searchParams.get('pointsCost')).toBe('6400');
    expect(url.searchParams.get('lenderCredit')).toBe('0');
    expect(url.searchParams.get('lenderCreditRate')).toBe('6.75');
    expect(url.searchParams.get('buydownType')).toBe('2-1');
    expect(url.searchParams.get('armInitialRate')).toBe('6.25');
    expect(url.searchParams.get('fifteenYearRate')).toBe('6');
    expect(url.searchParams.get('monthlyGrossIncome')).toBe('8500');
    expect(url.searchParams.get('otherMonthlyDebts')).toBe('600');
    expect(url.searchParams.get('homePrice')).toBe('400000');
    expect(url.searchParams.get('propertyTaxAnnual')).toBe('4800');
    expect(url.searchParams.get('homeInsuranceAnnual')).toBe('1800');
    expect(url.searchParams.get('hoaFees')).toBe('0');
    expect(url.searchParams.get('creditScore')).toBe('740');

    const five = new URL(EXAMPLE_FIVE_YEAR_HREF, 'https://dett.io');
    expect([...five.searchParams.keys()]).toEqual(keys);
    expect(five.searchParams.get('expectedYearsInHome')).toBe('5');
    expect(five.searchParams.get('buydownType')).toBe('2-1');
    expect(five.searchParams.get('loanAmount')).toBe(url.searchParams.get('loanAmount'));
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

    expect(DTI_YEAR1_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=8500&mortgagePayment=1669&propertyTax=4800&homeInsurance=1800&hoaFees=0&carPayments=420&studentLoans=180&creditCardMinimums=0&personalLoans=0&childSupport=0&otherDebts=0'
    );
    expect(DTI_YEAR2_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=8500&mortgagePayment=1867&propertyTax=4800&homeInsurance=1800&hoaFees=0&carPayments=420&studentLoans=180&creditCardMinimums=0&personalLoans=0&childSupport=0&otherDebts=0'
    );
    expect(DTI_YEAR3_HREF).toBe(
      '/calculators/dti?monthlyGrossIncome=8500&mortgagePayment=2076&propertyTax=4800&homeInsurance=1800&hoaFees=0&carPayments=420&studentLoans=180&creditCardMinimums=0&personalLoans=0&childSupport=0&otherDebts=0'
    );

    for (const [href, inputs] of [
      [DTI_YEAR1_HREF, DTI_YEAR1_INPUTS],
      [DTI_YEAR2_HREF, DTI_YEAR2_INPUTS],
      [DTI_YEAR3_HREF, DTI_YEAR3_INPUTS],
    ] as const) {
      const url = new URL(href, 'https://dett.io');
      expect(url.pathname).toBe('/calculators/dti');
      for (const key of dtiKeys) {
        expect(url.searchParams.get(key)).toBe(String(inputs[key as keyof typeof inputs]));
      }
    }
  });

  it('matches calculateLoanTimeline, monthlyPayment, calculateDTI, and the worked figures', () => {
    const seven = calculateLoanTimeline(EXAMPLE_INPUTS);
    const five = calculateLoanTimeline({ ...EXAMPLE_INPUTS, expectedYearsInHome: 5 });
    const buydown = seven.scenarios.find((row) => row.option === '2-1 Buydown');
    expect(buydown).toBeDefined();

    expect(YEAR1_PI).toBe(monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_YEAR1_RATE, 360));
    expect(YEAR2_PI).toBe(monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_YEAR2_RATE, 360));
    expect(YEAR3_PI).toBe(monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_NOTE_RATE, 360));
    expect(YEAR1_PI).toBeCloseTo(1669.27, 2);
    expect(YEAR2_PI).toBeCloseTo(1867.43, 2);
    expect(YEAR3_PI).toBeCloseTo(2075.51, 2);
    expect(YEAR1_PI_ROUNDED).toBe(1669);
    expect(YEAR2_PI_ROUNDED).toBe(1867);
    expect(YEAR3_PI_ROUNDED).toBe(2076);

    expect(YEAR1_ROW.housing).toBe(2219);
    expect(YEAR2_ROW.housing).toBe(2417);
    expect(YEAR3_ROW.housing).toBe(2626);
    expect(YEAR1_ROW.backEnd).toBe(33.2);
    expect(YEAR2_ROW.backEnd).toBe(35.5);
    expect(YEAR3_ROW.backEnd).toBe(38);
    expect(YEAR1_ROW.frontEnd).toBe(26.1);
    expect(YEAR2_ROW.frontEnd).toBe(28.4);
    expect(YEAR3_ROW.frontEnd).toBe(30.9);
    expect(YEAR1_ROW.totalDebts).toBe(2819);
    expect(YEAR2_ROW.totalDebts).toBe(3017);
    expect(YEAR3_ROW.totalDebts).toBe(3226);
    expect(YEAR1_ROW.fitsTotalDebtLine).toBe(true);
    expect(YEAR2_ROW.fitsTotalDebtLine).toBe(true);
    expect(YEAR3_ROW.fitsTotalDebtLine).toBe(false);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);

    expect(BUYDOWN_COST).toBe(7372);
    expect(CALCULATOR_BUYDOWN_COST).toBe(7372);
    expect(SEVEN_YEAR_BUYDOWN.netCost).toBe(144863);
    expect(SEVEN_YEAR_PAR.netCost).toBe(144863);
    expect(SEVEN_YEAR_POINTS.netCost).toBe(140012);
    expect(FIVE_YEAR_BUYDOWN.netCost).toBe(104933);
    expect(FIVE_YEAR_PAR.netCost).toBe(104933);
    expect(FIVE_YEAR_POINTS.netCost).toBe(103297);
    expect(SEVEN_YEAR_BUYDOWN.netCost).toBe(buydown!.netCost);
    expect(five.scenarios.find((row) => row.option === '2-1 Buydown')?.netCost).toBe(FIVE_YEAR_BUYDOWN.netCost);

    expect(POINTS_HOUSING).toBe(2520);
    expect(POINTS_BACK_END).toBe(36.7);
    expect(DTI_POINTS_RESULT.details.backEndDTI).toBe(calculateDTI(DTI_POINTS_INPUTS).details.backEndDTI);

    expect(DTI_YEAR1_RESULT.details.backEndDTI).toBe(calculateDTI(DTI_YEAR1_INPUTS).details.backEndDTI);
    expect(DTI_YEAR2_RESULT.details.housingCosts).toBe(2417);
    expect(DTI_YEAR3_RESULT.details.backEndDTI).toBe(38);

    expect(CALCULATOR_YEAR1_HOUSING).toBe(2219);
    expect(CALCULATOR_YEAR1_BACK_END).toBe(33.2);
    expect(CALCULATOR_YEAR1_BAND).toBe('comfortable');
    expect(CALCULATOR_MAX_PAYMENT_DURING_HOLD).toBe(1669);
    expect(buydown!.housingPayment).toBe(2219);
    expect(buydown!.maxPaymentDuringHold).toBe(1669);
    expect(EXAMPLE_STAY_YEARS).toBe(7);
  });

  it('registers the guide, the sitemap URL, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === BUYDOWN_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe(BUYDOWN_GUIDE_TITLE);
    expect(guide?.title.toLowerCase()).not.toContain('best');
    expect(guide?.description).toBe(BUYDOWN_GUIDE_DESCRIPTION);
    expect(guide?.category).toBe('decision');
    expect(guide?.readTime).toBe('8 min');
    expect(guide?.datePublished).toBe(BUYDOWN_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-22');
    expect(guide?.calculators.map((item) => item.href)).toEqual([
      EXAMPLE_TIMELINE_HREF,
      EXAMPLE_FIVE_YEAR_HREF,
      DTI_YEAR1_HREF,
      DTI_YEAR2_HREF,
      DTI_YEAR3_HREF,
    ]);
    expect(guide?.video).toEqual({
      muxPlaybackId: '6zRN5yQdDTJG6p7i021LvGGzYotr9ElIGfHm9BLz5q3s',
      title: BUYDOWN_GUIDE_TITLE,
      description: BUYDOWN_GUIDE_DESCRIPTION,
      durationSeconds: 30,
      uploadDate: '2026-12-22',
    });
    expect(guideFaqs[BUYDOWN_GUIDE_SLUG]).toEqual(buydownGuideFaqs);
    expect(guideFaqs[BUYDOWN_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(BUYDOWN_GUIDE_REVIEWED_LABEL).toBe('December 22, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${BUYDOWN_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(BUYDOWN_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('IsATwoOneBuydownWorthIt');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(sitemap().some((entry) => entry.url === 'https://dett.io/guides/is-a-2-1-buydown-worth-it')).toBe(
      true
    );
    expect(readRepo('public/llms.txt')).toContain(
      '- [Is a 2-1 Buydown Worth It?](https://dett.io/guides/is-a-2-1-buydown-worth-it): See how a 2-1 buydown payment starts lower, steps up each year, and returns to the full note payment on one labeled example, with the full payment checked against income and monthly debts'
    );

    const clozable = new URL(getClozableUrl({ placement: 'guide', calculatorSlug: BUYDOWN_GUIDE_SLUG }));
    expect(clozable.searchParams.get('utm_content')).toBe(BUYDOWN_GUIDE_SLUG);

    const answers = buydownGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('33.2%');
    expect(answers).toContain('38.0%');
    expect(answers).toContain('does not fit this example budget');
    expect(answers).toContain('Year 1 payment only');
  });

  it('cites only the Fannie Mae and CFPB pages named for this guide', () => {
    const allowed = ['fanniemae.com', 'consumerfinance.gov'];
    expect(BUYDOWN_GUIDE_SOURCES).toHaveLength(4);
    for (const source of BUYDOWN_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and a Year 1 winner label', () => {
    const copy = [
      readRepo('lib/guides/IsATwoOneBuydownWorthIt.tsx'),
      readRepo('lib/guides/buydownGuideExample.ts'),
    ].join('\n');
    const prose = copy.replace(BUYDOWN_GUIDE_DESCRIPTION, '');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/balanced pick/i);
    expect(copy).not.toMatch(/most-affordable/i);
    expect(copy).not.toMatch(/most affordable/i);
    expect(copy).not.toMatch(/homeloanagents/i);
    expect(prose).not.toMatch(/\$\d/);
    expect(copy).toContain('Last reviewed {BUYDOWN_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('Example household (illustrative, not a quote)');
    expect(copy).toContain('does not fit this example budget');
    expect(copy).toContain('Year 1 payment only');
    expect(copy).toContain('/guides/mortgage-if-moving-in-five-to-seven-years');
    expect(copy).toContain('/guides/how-much-does-a-higher-rate-change-my-mortgage-payment');
    expect(copy).toContain('/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house');
    expect(copy).toContain('/guides/true-monthly-mortgage-payment');
    expect(copy).toContain('/guides/what-are-closing-costs');
    expect(copy).toContain('/calculators/loan-timeline');
    expect(copy).toContain('/calculators/dti');
    expect(BUYDOWN_GUIDE_TITLE.toLowerCase()).not.toContain('best');
  });
});
