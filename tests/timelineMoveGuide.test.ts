import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateLoanTimeline } from '../lib/calculators/loanTimeline';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  ARM_ADJUSTED_PAYMENT,
  ARM_HAS_ADJUSTED_BY_YEAR_FIVE,
  ARM_HAS_ADJUSTED_BY_YEAR_SEVEN,
  ARM_MODEL_SAMPLE_COUNT,
  ARM_P10_TOTAL_PAID,
  ARM_P90_TOTAL_PAID,
  ARM_SHARE_OF_PATHS_BELOW_PAR,
  ARM_WORST_CASE_PAYMENT,
  ARM_WORST_CASE_RATE,
  ARM_YEAR_5,
  ARM_YEAR_6,
  ARM_YEAR_7,
  CAP_STEPS_DURING_STAY,
  EXAMPLE_ARM_INITIAL_RATE,
  EXAMPLE_ARM_PRODUCT,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_FIVE_YEAR_HREF,
  EXAMPLE_INPUTS,
  EXAMPLE_INPUT_KEYS,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_HOUSING_EXTRAS,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_OTHER_MINIMUMS,
  EXAMPLE_PAR_RATE,
  EXAMPLE_POINTS_COST,
  EXAMPLE_POINTS_RATE,
  EXAMPLE_STAY_YEARS,
  EXAMPLE_TIMELINE_HREF,
  EXPECTED_ADJUSTED_BUDGET,
  EXTRA_PRINCIPAL_BUDGET,
  EXTRA_PRINCIPAL_MONTHLY,
  FIRST_CAP_MONTH,
  FIVE_YEAR_ARM,
  FIVE_YEAR_FIFTEEN,
  FIVE_YEAR_LOWEST_NET_COST,
  FIVE_YEAR_OPTIONS,
  FIVE_YEAR_PAR,
  FIVE_YEAR_POINTS,
  HOUSING_SHARE_LINE,
  POINTS_BREAK_EVEN_MONTHS,
  POINTS_MONTHLY_SAVINGS,
  SEVEN_YEAR_ARM,
  SEVEN_YEAR_FIFTEEN,
  SEVEN_YEAR_LOWEST_NET_COST,
  SEVEN_YEAR_OPTIONS,
  SEVEN_YEAR_PAR,
  SEVEN_YEAR_POINTS,
  TIMELINE_GUIDE_REVIEWED_ISO,
  TIMELINE_GUIDE_REVIEWED_LABEL,
  TIMELINE_GUIDE_SLUG,
  TIMELINE_GUIDE_SOURCES,
  TOTAL_DEBT_SHARE_LINE,
  WORST_CASE_BUDGET,
  budgetForPrincipalAndInterest,
  timelineMoveGuideFaqs,
} from '../lib/guides/timelineMoveGuideExample';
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

describe('mortgage if moving in five to seven years', () => {
  it('does not change the loan-timeline calculator defaults', () => {
    const page = readRepo('app/calculators/loan-timeline/page.tsx');
    expect(page).toContain('loanAmount: 360000');
    expect(page).toContain('expectedYearsInHome: 7');
    expect(page).toContain('parRate: DEFAULT_RATES.thirtyYearFixed');
    expect(page).toContain('pointsRate: DEFAULT_RATES.thirtyYearFixed - 0.5');
    expect(page).toContain('pointsCost: 7200');
    expect(page).toContain('lenderCredit: 3600');
    expect(page).toContain('armInitialRate: DEFAULT_RATES.fiveOneArm');
    expect(page).toContain('armFixedPeriod: 5');
    expect(page).toContain('fifteenYearRate: DEFAULT_RATES.fifteenYearFixed');
    expect(page).toContain('monthlyGrossIncome: 0');
    expect(page).toContain('otherMonthlyDebts: 0');
    expect(EXAMPLE_MONTHLY_INCOME).not.toBe(0);
    expect(EXAMPLE_OTHER_DEBTS).not.toBe(0);
    expect(EXAMPLE_PAR_RATE).toBe(DEFAULT_RATES.thirtyYearFixed);
    expect(EXAMPLE_POINTS_RATE).toBe(DEFAULT_RATES.thirtyYearFixed - 0.5);
    expect(EXAMPLE_ARM_INITIAL_RATE).toBe(DEFAULT_RATES.fiveOneArm);
    expect(readRepo('lib/rates/defaultRates.ts')).toContain('thirtyYearFixed: 7.21');
    expect(readRepo('lib/rates/defaultRates.ts')).toContain('fifteenYearFixed: 6.54');
    expect(readRepo('lib/rates/defaultRates.ts')).toContain('fiveOneArm: 5.75');
  });

  it('prefills only the query params useUrlInputs can read, including income', () => {
    const keys = stateKeys(readRepo('app/calculators/loan-timeline/page.tsx'), 'LoanTimelineInputs');
    expect(keys).toEqual(EXAMPLE_INPUT_KEYS);

    const url = new URL(EXAMPLE_TIMELINE_HREF, 'https://dett.io');
    expect(url.pathname).toBe('/calculators/loan-timeline');
    expect([...url.searchParams.keys()]).toEqual(keys);
    expect(url.searchParams.get('loanAmount')).toBe(String(EXAMPLE_LOAN_AMOUNT));
    expect(url.searchParams.get('expectedYearsInHome')).toBe('7');
    expect(url.searchParams.get('parRate')).toBe(String(DEFAULT_RATES.thirtyYearFixed));
    expect(url.searchParams.get('pointsRate')).toBe(String(DEFAULT_RATES.thirtyYearFixed - 0.5));
    expect(url.searchParams.get('pointsCost')).toBe(String(EXAMPLE_POINTS_COST));
    expect(url.searchParams.get('armInitialRate')).toBe(String(DEFAULT_RATES.fiveOneArm));
    expect(url.searchParams.get('armFixedPeriod')).toBe('5');
    expect(url.searchParams.get('fifteenYearRate')).toBe(String(DEFAULT_RATES.fifteenYearFixed));
    expect(url.searchParams.get('monthlyGrossIncome')).toBe('11000');
    expect(url.searchParams.get('otherMonthlyDebts')).toBe('650');
    expect(url.searchParams.get('lenderCredit')).toBe('0');
    expect(url.searchParams.get('lenderCreditRate')).toBe(String(DEFAULT_RATES.thirtyYearFixed));
    expect(url.searchParams.get('buydownType')).toBe('none');
    expect(url.searchParams.get('homePrice')).toBe('450000');
    expect(url.searchParams.get('propertyTaxAnnual')).toBe('5400');
    expect(url.searchParams.get('homeInsuranceAnnual')).toBe('1800');

    const five = new URL(EXAMPLE_FIVE_YEAR_HREF, 'https://dett.io');
    expect([...five.searchParams.keys()]).toEqual(keys);
    expect(five.searchParams.get('expectedYearsInHome')).toBe('5');
    expect(five.searchParams.get('monthlyGrossIncome')).toBe('11000');
    expect(five.searchParams.get('loanAmount')).toBe(url.searchParams.get('loanAmount'));
  });

  it('matches calculateLoanTimeline and refuses a lower net cost whose payment misses the lines', () => {
    const seven = calculateLoanTimeline(EXAMPLE_INPUTS);
    const five = calculateLoanTimeline({ ...EXAMPLE_INPUTS, expectedYearsInHome: 5 });
    expect(seven.scenarios.map((row) => row.option)).toEqual(SEVEN_YEAR_OPTIONS.map((row) => row.option));
    expect(five.scenarios).toHaveLength(4);
    expect(EXAMPLE_ARM_PRODUCT).toBe('5/6 ARM');
    expect(EXAMPLE_OTHER_DEBTS).toBe(EXAMPLE_CAR_PAYMENT + EXAMPLE_OTHER_MINIMUMS);
    expect(EXAMPLE_MONTHLY_HOUSING_EXTRAS).toBe(600);

    for (const row of SEVEN_YEAR_OPTIONS) {
      const scenario = seven.scenarios.find((item) => item.option === row.option);
      expect(scenario).toBeDefined();
      expect(row.netCost).toBe(scenario!.netCost);
      expect(row.remainingBalance).toBe(scenario!.remainingBalance);
      expect(row.housingPayment).toBe(scenario!.housingPayment);
      expect(row.frontEndDti).toBe(scenario!.frontEndDti);
      expect(row.backEndDti).toBe(scenario!.backEndDti);
      expect(row.housingPayment).toBe(row.initialPayment + EXAMPLE_MONTHLY_HOUSING_EXTRAS);
      const budget = budgetForPrincipalAndInterest(row.initialPayment);
      expect(budget.housing).toBe(row.housingPayment);
      expect(budget.frontEnd).toBe(row.frontEndDti);
      expect(budget.backEnd).toBe(row.backEndDti);
      expect(row.fitsBudget).toBe(row.frontEndDti <= HOUSING_SHARE_LINE && row.backEndDti <= TOTAL_DEBT_SHARE_LINE);
    }

    expect(SEVEN_YEAR_PAR.initialPayment).toBe(2446);
    expect(SEVEN_YEAR_PAR.housingPayment).toBe(3046);
    expect(SEVEN_YEAR_PAR.frontEndDti).toBe(27.7);
    expect(SEVEN_YEAR_PAR.backEndDti).toBe(33.6);
    expect(SEVEN_YEAR_PAR.netCost).toBe(174658);
    expect(SEVEN_YEAR_PAR.remainingBalance).toBe(329188);
    expect(SEVEN_YEAR_PAR.fitsBudget).toBe(true);

    expect(SEVEN_YEAR_POINTS.initialPayment).toBe(2325);
    expect(SEVEN_YEAR_POINTS.netCost).toBe(169157);
    expect(SEVEN_YEAR_POINTS.remainingBalance).toBe(326624);
    expect(SEVEN_YEAR_POINTS.fitsBudget).toBe(true);
    expect(POINTS_MONTHLY_SAVINGS).toBe(121);
    expect(POINTS_BREAK_EVEN_MONTHS).toBe(60);

    expect(SEVEN_YEAR_ARM.initialPayment).toBe(2101);
    expect(SEVEN_YEAR_ARM.netCost).toBe(144384);
    expect(SEVEN_YEAR_ARM.fitsBudget).toBe(true);

    expect(SEVEN_YEAR_FIFTEEN.initialPayment).toBe(3144);
    expect(SEVEN_YEAR_FIFTEEN.housingPayment).toBe(3744);
    expect(SEVEN_YEAR_FIFTEEN.frontEndDti).toBe(34);
    expect(SEVEN_YEAR_FIFTEEN.backEndDti).toBe(39.9);
    expect(SEVEN_YEAR_FIFTEEN.netCost).toBe(138604);
    expect(SEVEN_YEAR_FIFTEEN.remainingBalance).toBe(234516);
    expect(SEVEN_YEAR_FIFTEEN.fitsHousingLine).toBe(false);
    expect(SEVEN_YEAR_FIFTEEN.fitsTotalDebtLine).toBe(false);
    expect(SEVEN_YEAR_FIFTEEN.fitsBudget).toBe(false);
    expect(SEVEN_YEAR_FIFTEEN.affordabilityBand).toBe('stretch');
    expect(SEVEN_YEAR_LOWEST_NET_COST.id).toBe('fifteen');
    expect(SEVEN_YEAR_LOWEST_NET_COST.fitsBudget).toBe(false);

    expect(ARM_ADJUSTED_PAYMENT).toBe(2307);
    expect(EXPECTED_ADJUSTED_BUDGET.fitsBudget).toBe(true);
    expect(EXPECTED_ADJUSTED_BUDGET.frontEnd).toBe(26.4);
    expect(EXPECTED_ADJUSTED_BUDGET.backEnd).toBe(32.3);
    expect(ARM_WORST_CASE_RATE).toBe(10.75);
    expect(ARM_WORST_CASE_PAYMENT).toBe(3197);
    expect(WORST_CASE_BUDGET.fitsBudget).toBe(false);
    expect(WORST_CASE_BUDGET.frontEnd).toBe(34.5);
    expect(WORST_CASE_BUDGET.backEnd).toBe(40.4);
    expect(ARM_YEAR_5.capRate).toBe(5.75);
    expect(ARM_YEAR_5.capBudget.fitsBudget).toBe(true);
    expect(ARM_YEAR_6.capPayment).toBe(2743);
    expect(ARM_YEAR_6.capBudget.frontEnd).toBe(30.4);
    expect(ARM_YEAR_6.capBudget.backEnd).toBe(36.3);
    expect(ARM_YEAR_6.capBudget.fitsBudget).toBe(false);
    expect(ARM_YEAR_7.capPayment).toBe(ARM_WORST_CASE_PAYMENT);
    expect(FIRST_CAP_MONTH).toBe(61);
    expect(CAP_STEPS_DURING_STAY.map((step) => step.rate)).toEqual([7.75, 8.75, 9.75, 10.75]);
    expect(ARM_HAS_ADJUSTED_BY_YEAR_SEVEN).toBe(true);
    expect(ARM_HAS_ADJUSTED_BY_YEAR_FIVE).toBe(false);
    expect(ARM_SHARE_OF_PATHS_BELOW_PAR).toBe(100);
    expect(ARM_MODEL_SAMPLE_COUNT).toBe(400);
    expect(ARM_P10_TOTAL_PAID).toBe(177951);
    expect(ARM_P90_TOTAL_PAID).toBe(185401);
    expect(EXTRA_PRINCIPAL_MONTHLY).toBe(832);
    expect(EXTRA_PRINCIPAL_BUDGET?.fitsBudget).toBe(false);

    expect(FIVE_YEAR_ARM.netCost).toBe(five.scenarios.find((row) => row.option === EXAMPLE_ARM_PRODUCT)?.netCost);
    expect(FIVE_YEAR_ARM.netCost).toBe(99996);
    expect(FIVE_YEAR_ARM.fitsBudget).toBe(true);
    expect(FIVE_YEAR_FIFTEEN.netCost).toBe(105018);
    expect(FIVE_YEAR_FIFTEEN.fitsBudget).toBe(false);
    expect(FIVE_YEAR_PAR.netCost).toBe(126388);
    expect(FIVE_YEAR_POINTS.netCost).toBe(124525);
    expect(FIVE_YEAR_POINTS.netCost).toBeLessThan(FIVE_YEAR_PAR.netCost);
    expect(FIVE_YEAR_LOWEST_NET_COST.id).toBe('arm');
    expect(FIVE_YEAR_OPTIONS.every((row) => row.initialPayment === SEVEN_YEAR_OPTIONS.find((item) => item.id === row.id)?.initialPayment)).toBe(true);
  });

  it('registers the guide, the sitemap date, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === TIMELINE_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe(
      'If I Plan to Move in Five to Seven Years, How Do a 30-Year Fixed, a 15-Year Fixed, an ARM, and Points Compare?'
    );
    expect(guide?.title.toLowerCase()).not.toContain('best');
    expect(guide?.category).toBe('decision');
    expect(guide?.datePublished).toBe(TIMELINE_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-08');
    expect(guide?.calculators[0]?.href).toBe(EXAMPLE_TIMELINE_HREF);
    expect(guide?.calculators[1]?.href).toBe(EXAMPLE_FIVE_YEAR_HREF);
    expect(guideFaqs[TIMELINE_GUIDE_SLUG]).toEqual(timelineMoveGuideFaqs);
    expect(guideFaqs[TIMELINE_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(TIMELINE_GUIDE_REVIEWED_LABEL).toBe('December 8, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${TIMELINE_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(TIMELINE_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('MortgageIfMovingInFiveToSevenYears');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(readRepo('app/guides/page.tsx')).toContain('guideCategories');

    const clozable = new URL(getClozableUrl({ placement: 'guide', calculatorSlug: TIMELINE_GUIDE_SLUG }));
    expect(clozable.searchParams.get('utm_content')).toBe(TIMELINE_GUIDE_SLUG);

    const answers = timelineMoveGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('34.0%');
    expect(answers).toContain('39.9%');
    expect(answers).toContain('34.5%');
    expect(answers).toContain('40.4%');
    expect(answers).toContain('does not treat the 15-year as the option to use');
  });

  it('cites only CFPB, Fannie Mae, and Freddie Mac pages', () => {
    const allowed = ['consumerfinance.gov', 'fanniemae.com', 'freddiemac.com'];
    expect(TIMELINE_GUIDE_SOURCES.length).toBeGreaterThanOrEqual(6);
    expect(HOUSING_SHARE_LINE).toBe(28);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);
    for (const source of TIMELINE_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and rate promises', () => {
    const copy = [
      readRepo('lib/guides/MortgageIfMovingInFiveToSevenYears.tsx'),
      readRepo('lib/guides/timelineMoveGuideExample.ts'),
    ].join('\n');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guarantee/i);
    expect(copy).not.toMatch(/qualif/i);
    expect(copy).not.toMatch(/homeloanagents/i);
    expect(copy).not.toMatch(/\$\d/);
    expect(copy).toContain('Last reviewed {TIMELINE_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('/compare/15-vs-30-year');
    expect(copy).toContain('/compare/arm-vs-fixed');
    expect(copy).toContain('/calculators/loan-timeline');
    expect(copy).toContain('does not treat the 15-year as the option to use');
    expect(copy).toContain('does not treat the ARM as the option to use');
    expect(EXAMPLE_STAY_YEARS).toBe(7);
  });
});
