import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateDTI, type DTIInputs } from '../lib/calculators/dti';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  DEBTS_ONLY_AMOUNT,
  DEBTS_ONLY_SHARE,
  DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO,
  DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL,
  DTI_BEFORE_BUYING_GUIDE_SLUG,
  DTI_BEFORE_BUYING_GUIDE_SOURCES,
  DTI_CAR_PAID_OFF_HREF,
  DTI_SCENARIOS,
  DTI_TARGET_HREF,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_CARD_MINIMUM,
  EXAMPLE_CARD_MINIMUM_LOWERED,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_HIGHER_MORTGAGE_PAYMENT,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_MORTGAGE_PAYMENT,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_STUDENT_LOAN,
  FANNIE_DU_MAXIMUM,
  FANNIE_MANUAL_HIGHER_BAND,
  FHA_MANUAL_HOUSING,
  FHA_MANUAL_TOTAL,
  HOUSING_SHARE_LINE,
  TOTAL_DEBT_SHARE_LINE,
  VA_DTI_STANDARD,
  dtiBeforeBuyingGuideFaqs,
  dtiScenario,
} from '../lib/guides/dtiBeforeBuyingGuideExample';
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

function inputDiff(left: DTIInputs, right: DTIInputs): (keyof DTIInputs)[] {
  return (Object.keys(left) as (keyof DTIInputs)[]).filter((key) => left[key] !== right[key]);
}

describe('what debt-to-income ratio before buying a house', () => {
  it('does not change the DTI calculator defaults', () => {
    const page = readRepo('app/calculators/dti/page.tsx');
    expect(page).toContain('monthlyGrossIncome: 10000');
    expect(page).toContain('mortgagePayment: 2200');
    expect(page).toContain('propertyTax: 5400');
    expect(page).toContain('homeInsurance: 1800');
    expect(page).toContain('hoaFees: 0');
    expect(page).toContain('carPayments: 450');
    expect(page).toContain('studentLoans: 300');
    expect(page).toContain('creditCardMinimums: 150');
    expect(page).toContain('personalLoans: 0');
    expect(page).toContain('childSupport: 0');
    expect(page).toContain('otherDebts: 0');
    expect(EXAMPLE_MONTHLY_INCOME).not.toBe(10000);
    expect(EXAMPLE_CAR_PAYMENT).not.toBe(450);
    expect(EXAMPLE_STUDENT_LOAN).not.toBe(300);
    expect(EXAMPLE_CARD_MINIMUM).not.toBe(150);
    expect(EXAMPLE_MORTGAGE_PAYMENT).not.toBe(2200);
  });

  it('prefills only the query params useUrlInputs can read', () => {
    const keys = stateKeys(readRepo('app/calculators/dti/page.tsx'), 'DTIInputs');
    expect(keys).toEqual([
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

    for (const row of DTI_SCENARIOS) {
      const url = new URL(row.href, 'https://dett.io');
      expect(url.pathname).toBe('/calculators/dti');
      expect([...url.searchParams.keys()]).toEqual(keys);
      for (const key of keys) {
        expect(url.searchParams.get(key)).toBe(String(row.inputs[key as keyof DTIInputs]));
      }
    }

    const targetUrl = new URL(DTI_TARGET_HREF, 'https://dett.io');
    expect(targetUrl.searchParams.get('monthlyGrossIncome')).toBe('8500');
    expect(targetUrl.searchParams.get('mortgagePayment')).toBe('1800');
    expect(targetUrl.searchParams.get('propertyTax')).toBe('3600');
    expect(targetUrl.searchParams.get('homeInsurance')).toBe('1440');
    expect(targetUrl.searchParams.get('carPayments')).toBe('490');
    expect(targetUrl.searchParams.get('studentLoans')).toBe('275');
    expect(targetUrl.searchParams.get('creditCardMinimums')).toBe('160');
    expect(targetUrl.searchParams.get('hoaFees')).toBe('0');
    expect(targetUrl.searchParams.get('personalLoans')).toBe('0');
    expect(targetUrl.searchParams.get('childSupport')).toBe('0');
    expect(targetUrl.searchParams.get('otherDebts')).toBe('0');

    const paidOff = new URL(DTI_CAR_PAID_OFF_HREF, 'https://dett.io');
    expect(paidOff.searchParams.get('carPayments')).toBe('0');
    expect(paidOff.searchParams.get('mortgagePayment')).toBe('1800');
  });

  it('matches calculateDTI and only calls a row a fit when both planning lines are met', () => {
    const target = dtiScenario('target');
    const carPaidOff = dtiScenario('carPaidOff');
    const cardsLowered = dtiScenario('cardsLowered');
    const higherPayment = dtiScenario('higherPayment');

    expect(EXAMPLE_ANNUAL_INCOME).toBe(102_000);
    expect(EXAMPLE_MONTHLY_TAX).toBe(300);
    expect(EXAMPLE_MONTHLY_INSURANCE).toBe(120);
    expect(DEBTS_ONLY_AMOUNT).toBe(925);
    expect(DEBTS_ONLY_SHARE).toBe(10.9);

    expect(inputDiff(target.inputs, carPaidOff.inputs)).toEqual(['carPayments']);
    expect(inputDiff(target.inputs, cardsLowered.inputs)).toEqual(['creditCardMinimums']);
    expect(inputDiff(target.inputs, higherPayment.inputs)).toEqual(['mortgagePayment']);
    expect(carPaidOff.inputs.carPayments).toBe(0);
    expect(cardsLowered.inputs.creditCardMinimums).toBe(EXAMPLE_CARD_MINIMUM_LOWERED);
    expect(higherPayment.inputs.mortgagePayment).toBe(EXAMPLE_HIGHER_MORTGAGE_PAYMENT);

    for (const row of DTI_SCENARIOS) {
      const result = calculateDTI(row.inputs);
      expect(row.frontEnd).toBe(result.details.frontEndDTI);
      expect(row.backEnd).toBe(result.details.backEndDTI);
      expect(row.housingCosts).toBe(result.details.housingCosts);
      expect(row.nonHousingDebts).toBe(result.details.nonHousingDebts);
      expect(row.totalMonthlyDebts).toBe(result.details.totalMonthlyDebts);
      expect(row.remainingIncome).toBe(result.details.remainingIncome);
      expect(row.housingCosts).toBe(
        row.inputs.mortgagePayment + EXAMPLE_PROPERTY_TAX_ANNUAL / 12 + EXAMPLE_INSURANCE_ANNUAL / 12
      );
      expect(row.fitsHousingLine).toBe(row.frontEnd <= HOUSING_SHARE_LINE);
      expect(row.fitsTotalDebtLine).toBe(row.backEnd <= TOTAL_DEBT_SHARE_LINE);
      expect(row.fitsBudget).toBe(row.fitsHousingLine && row.fitsTotalDebtLine);
    }

    expect(target.frontEnd).toBe(26.1);
    expect(target.backEnd).toBe(37);
    expect(target.housingCosts).toBe(2220);
    expect(target.nonHousingDebts).toBe(925);
    expect(target.totalMonthlyDebts).toBe(3145);
    expect(target.remainingIncome).toBe(5355);
    expect(target.fitsHousingLine).toBe(true);
    expect(target.fitsTotalDebtLine).toBe(false);
    expect(target.fitsBudget).toBe(false);

    expect(carPaidOff.frontEnd).toBe(26.1);
    expect(carPaidOff.backEnd).toBe(31.2);
    expect(carPaidOff.nonHousingDebts).toBe(435);
    expect(carPaidOff.totalMonthlyDebts).toBe(2655);
    expect(carPaidOff.remainingIncome).toBe(5845);
    expect(carPaidOff.fitsBudget).toBe(true);

    expect(cardsLowered.frontEnd).toBe(26.1);
    expect(cardsLowered.backEnd).toBe(36.1);
    expect(cardsLowered.nonHousingDebts).toBe(845);
    expect(cardsLowered.fitsHousingLine).toBe(true);
    expect(cardsLowered.fitsTotalDebtLine).toBe(false);
    expect(cardsLowered.fitsBudget).toBe(false);

    expect(higherPayment.frontEnd).toBe(29.6);
    expect(higherPayment.backEnd).toBe(40.5);
    expect(higherPayment.housingCosts).toBe(2520);
    expect(higherPayment.fitsHousingLine).toBe(false);
    expect(higherPayment.fitsTotalDebtLine).toBe(false);
    expect(higherPayment.fitsBudget).toBe(false);
    expect(higherPayment.backEnd).toBeLessThan(VA_DTI_STANDARD);
    expect(higherPayment.backEnd).toBeLessThan(FHA_MANUAL_TOTAL);
    expect(higherPayment.backEnd).toBeLessThan(FANNIE_MANUAL_HIGHER_BAND);
    expect(higherPayment.frontEnd).toBeLessThan(FHA_MANUAL_HOUSING);
    expect(higherPayment.frontEnd).toBeGreaterThan(HOUSING_SHARE_LINE);
  });

  it('registers the guide, the sitemap date, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === DTI_BEFORE_BUYING_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe('What Debt-to-Income Ratio Should I Have Before Buying a House?');
    expect(guide?.category).toBe('decision');
    expect(guide?.datePublished).toBe(DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-05');
    expect(guide?.calculators[0]?.href).toBe(DTI_TARGET_HREF);
    expect(guide?.calculators[1]?.href).toBe(DTI_CAR_PAID_OFF_HREF);
    expect(guideFaqs[DTI_BEFORE_BUYING_GUIDE_SLUG]).toEqual(dtiBeforeBuyingGuideFaqs);
    expect(guideFaqs[DTI_BEFORE_BUYING_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL).toBe('December 5, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('WhatDebtToIncomeRatioShouldIHave');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');

    const clozable = new URL(
      getClozableUrl({ placement: 'guide', calculatorSlug: DTI_BEFORE_BUYING_GUIDE_SLUG })
    );
    expect(clozable.searchParams.get('utm_content')).toBe(DTI_BEFORE_BUYING_GUIDE_SLUG);

    const answers = dtiBeforeBuyingGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('26.1%');
    expect(answers).toContain('37.0%');
    expect(answers).toContain('31.2%');
    expect(answers).toContain('36.1%');
    expect(answers).toContain('29.6%');
    expect(answers).toContain('40.5%');
    expect(answers).toContain('/learn/dti');
  });

  it('cites only CFPB, Fannie Mae, HUD, and the VA regulation', () => {
    const allowed = ['consumerfinance.gov', 'fanniemae.com', 'hud.gov', 'ecfr.gov'];
    expect(DTI_BEFORE_BUYING_GUIDE_SOURCES.length).toBeGreaterThanOrEqual(6);
    expect(FANNIE_DU_MAXIMUM).toBe(50);
    expect(FANNIE_MANUAL_HIGHER_BAND).toBe(45);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);
    expect(HOUSING_SHARE_LINE).toBe(28);
    expect(VA_DTI_STANDARD).toBe(41);
    for (const source of DTI_BEFORE_BUYING_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and rate promises', () => {
    const copy = [
      readRepo('lib/guides/WhatDebtToIncomeRatioShouldIHave.tsx'),
      readRepo('lib/guides/dtiBeforeBuyingGuideExample.ts'),
    ].join('\n');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guarantee/i);
    expect(copy).not.toMatch(/qualif/i);
    expect(copy).toContain('Last reviewed {DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('/learn/dti');
    expect(copy).toContain('/guides/car-student-loans-house-affordability');
    expect(copy).toContain('/guides/how-much-should-i-put-down-on-a-house');
    expect(copy).toContain('does not treat that change as enough');
    expect(copy).toContain('does not treat the higher payment as the one to use');
    expect(copy).not.toMatch(/\$\d/);
  });
});
