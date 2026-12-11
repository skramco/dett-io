import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateRecastVsRefi } from '../lib/calculators/recastVsRefi';
import { getClozableUrl } from '../lib/clozable';
import { guideFaqs } from '../lib/guides/guideFaqs';
import { guides } from '../lib/guides/guideData';
import {
  EXAMPLE_CLOSING_COSTS,
  EXAMPLE_CURRENT_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_FULL_HREF,
  EXAMPLE_INPUT_KEYS,
  EXAMPLE_INPUTS,
  EXAMPLE_LIQUID_SAVINGS,
  EXAMPLE_LUMP_SUM,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM,
  EXAMPLE_RECAST_FEE,
  EXAMPLE_RECAST_SAFE_HREF,
  EXAMPLE_RECAST_SAFE_LUMP,
  EXAMPLE_REFI_SAFE_HREF,
  EXAMPLE_REFI_SAFE_LUMP,
  EXAMPLE_RESERVE_TARGET,
  EXAMPLE_SAVINGS_RATE,
  EXAMPLE_YEARS_REMAINING,
  FULL_SCENARIO,
  HOUSING_SHARE_LINE,
  RECAST_GUIDE_REVIEWED_ISO,
  RECAST_GUIDE_REVIEWED_LABEL,
  RECAST_GUIDE_SLUG,
  RECAST_GUIDE_SOURCES,
  RECAST_SAFE_SCENARIO,
  REFI_RULE_OF_THUMB_MONTHS,
  REFI_SAFE_SCENARIO,
  TOTAL_DEBT_SHARE_LINE,
  lumpSumEndingValue,
  recastLumpSumGuideFaqs,
} from '../lib/guides/recastLumpSumGuideExample';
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

describe('recast, refinance, or prepay a lump sum', () => {
  it('does not change the recast calculator defaults', () => {
    const page = readRepo('app/calculators/recast-vs-refi/page.tsx');
    expect(page).toContain(
      'currentBalance: 320000, currentRate: 6.5, yearsRemaining: 27, lumpSumAmount: 50000'
    );
    expect(page).toContain('recastFee: 250, newRate: 6.0, newTerm: 30, closingCosts: 6000, savingsRate: 4');
    expect(EXAMPLE_CURRENT_BALANCE).toBe(320000);
    expect(EXAMPLE_CURRENT_RATE).toBe(6.5);
    expect(EXAMPLE_YEARS_REMAINING).toBe(27);
    expect(EXAMPLE_LUMP_SUM).toBe(50000);
    expect(EXAMPLE_RECAST_FEE).toBe(250);
    expect(EXAMPLE_NEW_RATE).toBe(6);
    expect(EXAMPLE_NEW_TERM).toBe(30);
    expect(EXAMPLE_CLOSING_COSTS).toBe(6000);
    expect(EXAMPLE_SAVINGS_RATE).toBe(4);
    expect(page).toContain("anchorField: 'newRate'");
  });

  it('prefills only the query params useUrlInputs can read', () => {
    const keys = stateKeys(readRepo('app/calculators/recast-vs-refi/page.tsx'), 'RecastVsRefinanceInputs');
    expect(keys).toEqual(EXAMPLE_INPUT_KEYS);

    const full = new URL(EXAMPLE_FULL_HREF, 'https://dett.io');
    const recastSafe = new URL(EXAMPLE_RECAST_SAFE_HREF, 'https://dett.io');
    const refiSafe = new URL(EXAMPLE_REFI_SAFE_HREF, 'https://dett.io');

    for (const url of [full, recastSafe, refiSafe]) {
      expect(url.pathname).toBe('/calculators/recast-vs-refi');
      expect([...url.searchParams.keys()]).toEqual(keys);
      expect(url.searchParams.get('currentBalance')).toBe('320000');
      expect(url.searchParams.get('currentRate')).toBe('6.5');
      expect(url.searchParams.get('yearsRemaining')).toBe('27');
      expect(url.searchParams.get('recastFee')).toBe('250');
      expect(url.searchParams.get('newRate')).toBe('6');
      expect(url.searchParams.get('newTerm')).toBe('30');
      expect(url.searchParams.get('closingCosts')).toBe('6000');
      expect(url.searchParams.get('savingsRate')).toBe('4');
    }

    expect(full.searchParams.get('lumpSumAmount')).toBe('50000');
    expect(recastSafe.searchParams.get('lumpSumAmount')).toBe(String(EXAMPLE_RECAST_SAFE_LUMP));
    expect(refiSafe.searchParams.get('lumpSumAmount')).toBe(String(EXAMPLE_REFI_SAFE_LUMP));
    expect(EXAMPLE_RECAST_SAFE_LUMP).toBe(35000);
    expect(EXAMPLE_REFI_SAFE_LUMP).toBe(29250);
  });

  it('matches calculateRecastVsRefi and refuses a lower net cost that misses the lines', () => {
    const full = calculateRecastVsRefi(EXAMPLE_INPUTS);
    const details = full.details;
    expect(FULL_SCENARIO.currentPayment).toBe(details.currentPayment);
    expect(FULL_SCENARIO.horizonYears).toBe(27);
    expect(FULL_SCENARIO.calculatorLowest.id).toBe('prepay');
    expect(FULL_SCENARIO.calculatorLowest.fitsHousehold).toBe(false);

    expect(FULL_SCENARIO.recast.payment).toBe(details.recastPayment);
    expect(FULL_SCENARIO.recast.interest).toBe(details.recastInterest);
    expect(FULL_SCENARIO.recast.remainingBalance).toBe(details.recastRemainingBalance);
    expect(FULL_SCENARIO.recast.netCost).toBe(details.recastNetCost);
    expect(FULL_SCENARIO.recast.upfront).toBe(EXAMPLE_LUMP_SUM + EXAMPLE_RECAST_FEE);

    expect(FULL_SCENARIO.refinance.payment).toBe(details.refiPayment);
    expect(FULL_SCENARIO.refinance.interest).toBe(details.refiInterest);
    expect(FULL_SCENARIO.refinance.remainingBalance).toBe(details.refiRemainingBalance);
    expect(FULL_SCENARIO.refinance.netCost).toBe(details.refiNetCost);
    expect(FULL_SCENARIO.refinance.upfront).toBe(EXAMPLE_LUMP_SUM + EXAMPLE_CLOSING_COSTS);

    expect(FULL_SCENARIO.prepay.payment).toBe(details.currentPayment);
    expect(FULL_SCENARIO.prepay.interest).toBe(details.prepayInterest);
    expect(FULL_SCENARIO.prepay.remainingBalance).toBe(details.prepayRemainingBalance);
    expect(FULL_SCENARIO.prepay.netCost).toBe(details.prepayNetCost);
    expect(FULL_SCENARIO.prepay.monthsSaved).toBe(details.prepayMonthsSaved);
    expect(FULL_SCENARIO.prepay.upfront).toBe(EXAMPLE_LUMP_SUM);

    expect(FULL_SCENARIO.currentPayment).toBe(2098);
    expect(FULL_SCENARIO.recast.payment).toBe(1770);
    expect(FULL_SCENARIO.recast.paymentChange).toBe(328);
    expect(FULL_SCENARIO.recast.interest).toBe(303479);
    expect(FULL_SCENARIO.recast.netCost).toBe(539222);
    expect(FULL_SCENARIO.refinance.payment).toBe(1619);
    expect(FULL_SCENARIO.refinance.paymentChange).toBe(479);
    expect(FULL_SCENARIO.refinance.interest).toBe(307698);
    expect(FULL_SCENARIO.refinance.remainingBalance).toBe(53211);
    expect(FULL_SCENARIO.refinance.netCost).toBe(510206);
    expect(FULL_SCENARIO.prepay.interest).toBe(193889);
    expect(FULL_SCENARIO.prepay.monthsSaved).toBe(102);
    expect(FULL_SCENARIO.prepay.calculatorYearsSaved).toBe(9);
    expect(FULL_SCENARIO.prepay.netCost).toBe(472781);

    expect(FULL_SCENARIO.prepay.frontEndDti).toBe(29.5);
    expect(FULL_SCENARIO.prepay.backEndDti).toBe(36.3);
    expect(FULL_SCENARIO.prepay.fitsBudget).toBe(false);
    expect(FULL_SCENARIO.prepay.fitsHousehold).toBe(false);
    expect(FULL_SCENARIO.keep.frontEndDti).toBe(FULL_SCENARIO.prepay.frontEndDti);
    expect(FULL_SCENARIO.keep.fitsBudget).toBe(false);
    expect(FULL_SCENARIO.recast.frontEndDti).toBe(26);
    expect(FULL_SCENARIO.recast.backEndDti).toBe(32.8);
    expect(FULL_SCENARIO.recast.fitsBudget).toBe(true);
    expect(FULL_SCENARIO.refinance.frontEndDti).toBe(24.4);
    expect(FULL_SCENARIO.refinance.backEndDti).toBe(31.3);
    expect(FULL_SCENARIO.refinance.fitsBudget).toBe(true);

    expect(EXAMPLE_LIQUID_SAVINGS).toBe(53250);
    expect(EXAMPLE_RESERVE_TARGET).toBe(18000);
    expect(FULL_SCENARIO.recast.cashLeft).toBe(3000);
    expect(FULL_SCENARIO.refinance.cashLeft).toBe(-2750);
    expect(FULL_SCENARIO.prepay.cashLeft).toBe(3250);
    expect(FULL_SCENARIO.keep.cashLeft).toBe(EXAMPLE_LIQUID_SAVINGS);
    expect(FULL_SCENARIO.recast.keepsReserve).toBe(false);
    expect(FULL_SCENARIO.refinance.keepsReserve).toBe(false);
    expect(FULL_SCENARIO.prepay.keepsReserve).toBe(false);
    expect(FULL_SCENARIO.keep.keepsReserve).toBe(true);
    expect(FULL_SCENARIO.rows.every((row) => row.fitsHousehold === false)).toBe(true);

    const untouched = calculateRecastVsRefi({ ...EXAMPLE_INPUTS, lumpSumAmount: 0, recastFee: 0 });
    expect(FULL_SCENARIO.keep.payment).toBe(untouched.details.currentPayment);
    expect(FULL_SCENARIO.keep.interest).toBe(untouched.details.recastInterest);
    expect(FULL_SCENARIO.keep.interest).toBe(359679);
    expect(FULL_SCENARIO.keep.lumpEndingValue).toBe(146970);
    expect(FULL_SCENARIO.keep.lumpEarnings).toBe(96970);
    expect(FULL_SCENARIO.keep.netCost).toBe(582710);
    const horizonMonths = EXAMPLE_YEARS_REMAINING * 12;
    expect(Math.round(lumpSumEndingValue(EXAMPLE_LUMP_SUM, EXAMPLE_SAVINGS_RATE, horizonMonths))).toBe(146970);

    expect(FULL_SCENARIO.recastFeeBreakEvenMonths).toBeCloseTo(0.763, 2);
    expect(FULL_SCENARIO.refiBreakEvenMonths).toBeCloseTo(12.526, 2);
    expect(FULL_SCENARIO.refiBreakEvenMonths).toBeLessThan(REFI_RULE_OF_THUMB_MONTHS);
    expect(FULL_SCENARIO.refiVersusRecastBreakEvenMonths).toBeCloseTo(38.026, 2);

    const safeRecast = calculateRecastVsRefi({ ...EXAMPLE_INPUTS, lumpSumAmount: EXAMPLE_RECAST_SAFE_LUMP });
    expect(RECAST_SAFE_SCENARIO.recast.netCost).toBe(safeRecast.details.recastNetCost);
    expect(RECAST_SAFE_SCENARIO.recast.payment).toBe(1868);
    expect(RECAST_SAFE_SCENARIO.recast.frontEndDti).toBe(27);
    expect(RECAST_SAFE_SCENARIO.recast.backEndDti).toBe(33.9);
    expect(RECAST_SAFE_SCENARIO.recast.cashLeft).toBe(EXAMPLE_RESERVE_TARGET);
    expect(RECAST_SAFE_SCENARIO.recast.fitsHousehold).toBe(true);
    expect(RECAST_SAFE_SCENARIO.refinance.cashLeft).toBe(12250);
    expect(RECAST_SAFE_SCENARIO.refinance.fitsBudget).toBe(true);
    expect(RECAST_SAFE_SCENARIO.refinance.keepsReserve).toBe(false);
    expect(RECAST_SAFE_SCENARIO.refinance.fitsHousehold).toBe(false);
    expect(RECAST_SAFE_SCENARIO.prepay.fitsBudget).toBe(false);
    expect(RECAST_SAFE_SCENARIO.prepay.monthsSaved).toBe(77);
    expect(RECAST_SAFE_SCENARIO.prepay.netCost).toBe(safeRecast.details.prepayNetCost);

    const safeRefi = calculateRecastVsRefi({ ...EXAMPLE_INPUTS, lumpSumAmount: EXAMPLE_REFI_SAFE_LUMP });
    expect(REFI_SAFE_SCENARIO.refinance.netCost).toBe(safeRefi.details.refiNetCost);
    expect(REFI_SAFE_SCENARIO.refinance.payment).toBe(1743);
    expect(REFI_SAFE_SCENARIO.refinance.remainingBalance).toBe(57301);
    expect(REFI_SAFE_SCENARIO.refinance.frontEndDti).toBe(25.7);
    expect(REFI_SAFE_SCENARIO.refinance.backEndDti).toBe(32.6);
    expect(REFI_SAFE_SCENARIO.refinance.cashLeft).toBe(EXAMPLE_RESERVE_TARGET);
    expect(REFI_SAFE_SCENARIO.refinance.fitsHousehold).toBe(true);
    expect(REFI_SAFE_SCENARIO.refinance.netCost).toBeLessThan(RECAST_SAFE_SCENARIO.recast.netCost);
    expect(REFI_SAFE_SCENARIO.prepay.fitsHousehold).toBe(false);
    expect(REFI_SAFE_SCENARIO.prepay.netCost).toBeLessThan(REFI_SAFE_SCENARIO.refinance.netCost);
    expect(REFI_SAFE_SCENARIO.refiBreakEvenMonths).toBeCloseTo(16.921, 2);
    expect(REFI_SAFE_SCENARIO.refiBreakEvenMonths).toBeLessThan(REFI_RULE_OF_THUMB_MONTHS);

    expect(HOUSING_SHARE_LINE).toBe(28);
    expect(TOTAL_DEBT_SHARE_LINE).toBe(36);
  });

  it('registers the guide, the sitemap date, and the Clozable slug', () => {
    const guide = guides.find((item) => item.slug === RECAST_GUIDE_SLUG);
    expect(guide).toBeDefined();
    expect(guide?.title).toBe(
      'If I Have a Lump Sum, How Do a Recast, a Refinance, a Principal Prepayment, and Keeping the Cash Compare?'
    );
    expect(guide?.title.toLowerCase()).not.toContain('best');
    expect(guide?.category).toBe('decision');
    expect(guide?.datePublished).toBe(RECAST_GUIDE_REVIEWED_ISO);
    expect(guide?.dateModified).toBe('2026-12-11');
    expect(guide?.calculators[0]?.href).toBe(EXAMPLE_FULL_HREF);
    expect(guide?.calculators[1]?.href).toBe(EXAMPLE_RECAST_SAFE_HREF);
    expect(guide?.calculators[2]?.href).toBe(EXAMPLE_REFI_SAFE_HREF);
    expect(guideFaqs[RECAST_GUIDE_SLUG]).toEqual(recastLumpSumGuideFaqs);
    expect(guideFaqs[RECAST_GUIDE_SLUG]?.length).toBeGreaterThanOrEqual(5);
    expect(staticPageLastUpdated['/guides']).toBe('2026-12-05');
    expect(RECAST_GUIDE_REVIEWED_LABEL).toBe('December 11, 2026');

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${RECAST_GUIDE_REVIEWED_ISO}T00:00:00Z`));
    expect(formatted).toBe(RECAST_GUIDE_REVIEWED_LABEL);

    expect(readRepo('lib/guides/guideContent.tsx')).toContain('RecastRefinanceOrPrepayLumpSum');
    expect(readRepo('app/sitemap.ts')).toContain('guide.dateModified ?? guidesLastUpdated');
    expect(readRepo('app/guides/page.tsx')).toContain('guideCategories');

    const clozable = new URL(getClozableUrl({ placement: 'guide', calculatorSlug: RECAST_GUIDE_SLUG }));
    expect(clozable.searchParams.get('utm_content')).toBe(RECAST_GUIDE_SLUG);

    const answers = recastLumpSumGuideFaqs.map((faq) => faq.answer).join('\n');
    expect(answers).toContain('29.5%');
    expect(answers).toContain('36.3%');
    expect(answers).toContain('does not treat prepay as the option to use');
    expect(answers).toContain('does not treat the full lump sum as the option to use');
    expect(answers).toContain('does not treat the lower net cost as the only path that fits');
  });

  it('cites only CFPB, Fannie Mae, and Freddie Mac pages', () => {
    const allowed = ['consumerfinance.gov', 'fanniemae.com', 'freddiemac.com'];
    expect(RECAST_GUIDE_SOURCES.length).toBeGreaterThanOrEqual(6);
    for (const source of RECAST_GUIDE_SOURCES) {
      const host = new URL(source.href).hostname.replace(/^www\./, '');
      expect(allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))).toBe(true);
    }
  });

  it('keeps the new copy free of em dashes, approval language, and rate promises', () => {
    const copy = [
      readRepo('lib/guides/RecastRefinanceOrPrepayLumpSum.tsx'),
      readRepo('lib/guides/recastLumpSumGuideExample.ts'),
    ].join('\n');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/approv/i);
    expect(copy).not.toMatch(/\bbest\b/i);
    expect(copy).not.toMatch(/guarantee/i);
    expect(copy).not.toMatch(/qualif/i);
    expect(copy).not.toMatch(/homeloanagents/i);
    expect(copy).not.toMatch(/\$\d/);
    expect(copy).toContain('Last reviewed {RECAST_GUIDE_REVIEWED_LABEL}');
    expect(copy).toContain('calculatorSlug={SLUG}');
    expect(copy).toContain('/compare/recast-vs-refinance');
    expect(copy).toContain('/guides/should-i-refinance');
    expect(copy).toContain('/guides/pay-extra-mortgage-or-invest');
    expect(copy).toContain('/calculators/recast-vs-refi');
    expect(copy).toContain('does not treat prepay as the option to use');
    expect(copy).toContain('does not treat the full lump sum as the option to use');
    expect(copy).toContain('does not treat the lower net cost as the only path that fits');
    expect(copy).toContain('does not treat an FHA or VA recast as available');
  });
});
