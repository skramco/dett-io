import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { EMBED_CALCULATOR_SLUGS, getEmbedCalculator } from '../lib/embed/catalog';
import {
  LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT,
  LO_DESKTOP_TAB_COUNT,
  buildLoCalculatorNav,
  catalogCategories,
  groupCalculators,
  hashForCalculator,
  hrefForActiveCalculator,
  nextBoundedIndex,
  parseCalculatorHash,
  resolveActiveCalculator,
  syncedCalculatorLocation,
  toNavCalculators,
  type LoNavCalculator,
  type LoPickInput,
} from '../lib/lo/calculatorNav';
import { fetchLoCalculatorPicks, normalizeLoCalculatorPicks } from '../lib/lo/loadPicks';
import { AFFORDABILITY_CALCULATOR_SLUG } from '../lib/lo/profile';

const root = path.join(__dirname, '..');

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function picks(slugs: readonly string[]): LoPickInput[] {
  return slugs.map((slug, sortOrder) => ({ slug, sortOrder }));
}

const eightSlugs = [
  'affordability',
  'mortgage-cost',
  'refinance',
  'rent-vs-buy',
  'fha',
  'payoff',
  'loan-timeline',
  'dti',
] as const;

const sixteenSlugs = [
  AFFORDABILITY_CALCULATOR_SLUG,
  ...EMBED_CALCULATOR_SLUGS.filter((slug) => slug !== AFFORDABILITY_CALCULATOR_SLUG),
];

function calculators(slugs: readonly string[]): LoNavCalculator[] {
  return toNavCalculators(picks(slugs));
}

function slugsIn(groups: { calculators: { slug: string }[] }[]): string[] {
  return groups.flatMap((group) => group.calculators.map((calculator) => calculator.slug));
}

describe('loan officer calculator nav', () => {
  it('uses the four catalog category names, in catalog order', () => {
    expect(catalogCategories()).toEqual(['Core', 'Comparison', 'Payoff', 'Qualification']);
  });

  it('locks Affordability first without mutating the saved picks', () => {
    const saved = picks(['fha', 'rent-vs-buy', 'affordability', 'dti']);
    const snapshot = saved.map((pick) => ({ ...pick }));
    const ordered = toNavCalculators(saved);
    expect(saved).toEqual(snapshot);
    expect(ordered.map((calculator) => calculator.slug)).toEqual([
      'affordability',
      'fha',
      'rent-vs-buy',
      'dti',
    ]);
    expect(ordered[0]?.name).toBe('Affordability');
    expect(ordered[0]?.description).toBe(getEmbedCalculator('affordability')?.description);
  });

  it('shows the first four picks on desktop and puts the rest under More', () => {
    const ordered = calculators(eightSlugs);
    const nav = buildLoCalculatorNav(ordered, 'affordability');

    expect(LO_DESKTOP_TAB_COUNT).toBe(4);
    expect(nav.showMore).toBe(true);
    expect(nav.desktopMoreCount).toBe(4);
    expect(nav.desktopTabs.map((tab) => tab.calculator.slug)).toEqual([
      'affordability',
      'mortgage-cost',
      'refinance',
      'rent-vs-buy',
    ]);
    expect(nav.desktopTabs.map((tab) => tab.fromMore)).toEqual([false, false, false, false]);
    expect(nav.desktopTabs[0]?.startHere).toBe(true);
    expect(nav.desktopOverflow.map((calculator) => calculator.slug)).toEqual([
      'fha',
      'payoff',
      'loan-timeline',
      'dti',
    ]);
    expect(nav.mobilePills.map((pill) => pill.calculator.slug)).toEqual(['affordability']);
    expect(nav.mobileMoreCount).toBe(7);
    expect(slugsIn(nav.mobileSheet).sort()).toEqual([...eightSlugs.slice(1)].sort());
    expect(nav.mobileSheet.map((group) => group.category)).toEqual([
      'Core',
      'Comparison',
      'Payoff',
      'Qualification',
    ]);
  });

  it('scales to all 16 picks and groups only the remaining ones', () => {
    const ordered = calculators(sixteenSlugs);
    const nav = buildLoCalculatorNav(ordered, 'affordability');
    const menuSlugs = slugsIn(nav.desktopMenu);

    expect(ordered).toHaveLength(16);
    expect(nav.desktopTabs).toHaveLength(4);
    expect(nav.desktopMoreCount).toBe(12);
    expect(nav.mobileMoreCount).toBe(15);
    expect(menuSlugs).toHaveLength(12);
    expect(menuSlugs).toEqual(sixteenSlugs.slice(4));
    expect(nav.desktopMenu.map((group) => group.category)).toEqual([
      'Core',
      'Comparison',
      'Payoff',
      'Qualification',
    ]);
    for (const slug of nav.desktopTabs.map((tab) => tab.calculator.slug)) {
      expect(menuSlugs).not.toContain(slug);
    }
    expect(slugsIn(nav.mobileSheet)).toEqual(sixteenSlugs.slice(1));
    expect(slugsIn(nav.mobileSheet)).not.toContain('affordability');
  });

  it('keeps an overflow pick as a fifth tab and does not change saved order', () => {
    const ordered = calculators(eightSlugs);
    const before = ordered.map((calculator) => calculator.slug);
    const nav = buildLoCalculatorNav(ordered, 'fha');

    expect(ordered.map((calculator) => calculator.slug)).toEqual(before);
    expect(nav.ordered.map((calculator) => calculator.slug)).toEqual(before);
    expect(nav.desktopTabs.map((tab) => tab.calculator.slug)).toEqual([
      'affordability',
      'mortgage-cost',
      'refinance',
      'rent-vs-buy',
      'fha',
    ]);
    expect(nav.desktopTabs[4]?.fromMore).toBe(true);
    expect(nav.desktopTabs[4]?.startHere).toBe(false);
    expect(nav.desktopOverflow.map((calculator) => calculator.slug)).toEqual(before.slice(4));
    expect(slugsIn(nav.desktopMenu).sort()).toEqual([...before.slice(4)].sort());
    expect(nav.desktopMoreCount).toBe(4);
    expect(nav.mobilePills.map((pill) => pill.calculator.slug)).toEqual(['affordability', 'fha']);
    expect(nav.mobilePills[1]?.fromMore).toBe(false);
    expect(nav.mobileMoreCount).toBe(6);
    expect(slugsIn(nav.mobileSheet)).not.toContain('affordability');
    expect(slugsIn(nav.mobileSheet)).not.toContain('fha');
    expect(slugsIn(nav.mobileSheet)).toHaveLength(6);
  });

  it('groups the 8-pick menu by category and skips empty groups', () => {
    const nav = buildLoCalculatorNav(calculators(eightSlugs), 'affordability');
    expect(nav.desktopMenu.map((group) => group.category)).toEqual([
      'Comparison',
      'Payoff',
      'Qualification',
    ]);
    expect(nav.desktopMenu.map((group) => group.calculators.map((calculator) => calculator.slug))).toEqual([
      ['loan-timeline'],
      ['payoff'],
      ['fha', 'dti'],
    ]);
    expect(nav.desktopMenu[2]?.calculators[0]?.description).toBe(getEmbedCalculator('fha')?.description);
    expect(slugsIn(nav.desktopMenu)).not.toContain('va');
    expect(slugsIn(nav.desktopMenu)).not.toContain('pmi');
    expect(slugsIn(nav.mobileSheet)).not.toContain('va');
  });

  it('has no More control when the LO picked four or fewer', () => {
    for (const count of [1, 2, 3, 4]) {
      const ordered = calculators(eightSlugs.slice(0, count));
      const nav = buildLoCalculatorNav(ordered, ordered[Math.min(1, count - 1)]?.slug ?? 'affordability');
      expect(nav.showMore).toBe(false);
      expect(nav.desktopMoreCount).toBe(0);
      expect(nav.mobileMoreCount).toBe(0);
      expect(nav.desktopMenu).toEqual([]);
      expect(nav.mobileSheet).toEqual([]);
      expect(nav.desktopTabs.map((tab) => tab.calculator.slug)).toEqual(ordered.map((calculator) => calculator.slug));
      expect(nav.mobilePills.map((pill) => pill.calculator.slug)).toEqual(ordered.map((calculator) => calculator.slug));
      expect(nav.desktopTabs.some((tab) => tab.fromMore)).toBe(false);
    }
  });

  it('shows More once there is a fifth pick', () => {
    const nav = buildLoCalculatorNav(calculators(eightSlugs.slice(0, 5)), 'fha');
    expect(nav.showMore).toBe(true);
    expect(nav.desktopMoreCount).toBe(1);
    expect(nav.desktopTabs.at(-1)?.calculator.slug).toBe('fha');
    expect(nav.desktopTabs.at(-1)?.fromMore).toBe(true);
    expect(slugsIn(nav.desktopMenu)).toEqual(['fha']);
  });

  it('drops unknown slugs and duplicate picks while keeping Affordability first', () => {
    expect(
      normalizeLoCalculatorPicks([
        { calculator_slug: 'not-real', sort_order: 0 },
        { calculator_slug: 'fha', sort_order: 2 },
        { calculator_slug: 'fha', sort_order: 4 },
        { calculator_slug: 'affordability', sort_order: 5 },
        { calculator_slug: 'dti', sort_order: 1.5 },
        { calculator_slug: 'dti', sort_order: 3 },
      ]).map((pick) => pick.slug),
    ).toEqual(['affordability', 'fha', 'dti']);
  });

  it('throws when the pick query fails and returns nothing for an empty profile', async () => {
    const fetchRows = vi.fn(async () => ({ data: null, error: { message: 'unavailable' } }));
    await expect(fetchLoCalculatorPicks('profile-1', fetchRows)).rejects.toThrow('unavailable');

    const empty = vi.fn(async () => ({ data: [], error: null }));
    await expect(fetchLoCalculatorPicks('profile-1', empty)).resolves.toEqual([]);
  });
});

describe('loan officer calculator hash routing', () => {
  const picked = [...eightSlugs];

  it('opens a picked calculator from the hash and keeps Affordability clean', () => {
    expect(parseCalculatorHash('#fha')).toBe('fha');
    expect(parseCalculatorHash('#FHA')).toBe('fha');
    expect(parseCalculatorHash('#interest-sensitivity')).toBe('interest-sensitivity');
    expect(parseCalculatorHash('')).toBeNull();
    expect(parseCalculatorHash('#')).toBeNull();
    expect(parseCalculatorHash('#homePrice=400000')).toBeNull();
    expect(parseCalculatorHash('#fha&x=1')).toBeNull();

    expect(resolveActiveCalculator('#fha', picked)).toBe('fha');
    expect(resolveActiveCalculator('#interest-sensitivity', picked)).toBe('affordability');
    expect(resolveActiveCalculator('#va', picked)).toBe('affordability');
    expect(resolveActiveCalculator('#nope', picked)).toBe('affordability');
    expect(resolveActiveCalculator('', picked)).toBe('affordability');
    expect(resolveActiveCalculator('#affordability', picked)).toBe('affordability');

    expect(hashForCalculator('affordability')).toBe('');
    expect(hashForCalculator('fha')).toBe('#fha');
  });

  it('keeps the hash in sync and preserves the query string', () => {
    expect(syncedCalculatorLocation('https://dett.io/lo/casey-rivera#fha', picked)).toEqual({
      slug: 'fha',
      href: '/lo/casey-rivera#fha',
    });
    expect(syncedCalculatorLocation('https://dett.io/lo/casey-rivera?utm=1#payoff', picked)).toEqual({
      slug: 'payoff',
      href: '/lo/casey-rivera?utm=1#payoff',
    });
    expect(syncedCalculatorLocation('https://dett.io/lo/casey-rivera#va', picked)).toEqual({
      slug: 'affordability',
      href: '/lo/casey-rivera',
    });
    expect(syncedCalculatorLocation('https://dett.io/lo/casey-rivera#affordability', picked)).toEqual({
      slug: 'affordability',
      href: '/lo/casey-rivera',
    });
    expect(syncedCalculatorLocation('https://dett.io/lo/casey-rivera', picked)).toEqual({
      slug: 'affordability',
      href: '/lo/casey-rivera',
    });
    expect(hrefForActiveCalculator('https://dett.io/lo/casey-rivera?preview=1#fha', 'affordability')).toBe(
      '/lo/casey-rivera?preview=1',
    );
    expect(hrefForActiveCalculator('https://dett.io/lo/casey-rivera?preview=1', 'loan-timeline')).toBe(
      '/lo/casey-rivera?preview=1#loan-timeline',
    );
  });
});

describe('loan officer calculator keyboard movement', () => {
  const tabs = { next: ['ArrowRight'], previous: ['ArrowLeft'] };
  const menu = { next: ['ArrowDown'], previous: ['ArrowUp'] };

  it('moves between tabs with Left, Right, Home, and End and stops at the ends', () => {
    expect(nextBoundedIndex(0, 4, 'ArrowRight', tabs)).toBe(1);
    expect(nextBoundedIndex(3, 4, 'ArrowRight', tabs)).toBe(3);
    expect(nextBoundedIndex(0, 4, 'ArrowLeft', tabs)).toBe(0);
    expect(nextBoundedIndex(2, 4, 'ArrowLeft', tabs)).toBe(1);
    expect(nextBoundedIndex(2, 4, 'Home', tabs)).toBe(0);
    expect(nextBoundedIndex(2, 4, 'End', tabs)).toBe(3);
    expect(nextBoundedIndex(1, 4, 'ArrowDown', tabs)).toBeNull();
  });

  it('moves the menu with Up, Down, Home, and End', () => {
    expect(nextBoundedIndex(0, 6, 'ArrowDown', menu)).toBe(1);
    expect(nextBoundedIndex(5, 6, 'ArrowDown', menu)).toBe(5);
    expect(nextBoundedIndex(0, 6, 'ArrowUp', menu)).toBe(0);
    expect(nextBoundedIndex(3, 6, 'ArrowUp', menu)).toBe(2);
    expect(nextBoundedIndex(3, 6, 'Home', menu)).toBe(0);
    expect(nextBoundedIndex(3, 6, 'End', menu)).toBe(5);
    expect(nextBoundedIndex(1, 6, 'ArrowRight', menu)).toBeNull();
    expect(nextBoundedIndex(0, 0, 'Home', menu)).toBeNull();
  });
});

describe('loan officer calculator nav wiring', () => {
  const navSources = [
    'components/lo/LoCalculatorNav.tsx',
    'components/lo/LoCalculatorMenu.tsx',
    'components/lo/LoCalculatorSheet.tsx',
    'components/lo/LoCalculatorGroups.tsx',
    'components/lo/LoCalculatorWorkspace.tsx',
    'components/lo/LoActiveCalculator.tsx',
    'components/lo/LoPageView.tsx',
    'lib/lo/calculatorNav.ts',
  ].map(read);

  const navSource = navSources.join('\n');

  it('reuses the embed calculator page map and mounts only the active page', () => {
    const imports = read('components/mui/calculatorPageImports.ts');
    const embed = read('components/mui/EmbedClientOnly.tsx');
    const active = read('components/lo/LoActiveCalculator.tsx');

    for (const slug of EMBED_CALCULATOR_SLUGS) {
      expect(imports).toContain(`@/app/calculators/${slug}/page`);
    }
    expect(embed).toContain('calculatorPageImports');
    expect(embed).not.toContain("@/app/calculators/affordability/page");
    expect(active).toContain('calculatorPageImports[slug]');
    expect(active).not.toContain('<StickyResultBar');
    expect(navSource).not.toContain('<StickyResultBar');
  });

  it('exposes tabs, More, the menu, and the mobile sheet to assistive tech', () => {
    const nav = read('components/lo/LoCalculatorNav.tsx');
    const menu = read('components/lo/LoCalculatorMenu.tsx');
    const sheet = read('components/lo/LoCalculatorSheet.tsx');
    const groups = read('components/lo/LoCalculatorGroups.tsx');

    expect(nav).toContain('role="tablist"');
    expect(nav).toContain('role="tab"');
    expect(nav).toContain('aria-selected={selected}');
    expect(nav).toContain('aria-expanded={expanded}');
    expect(nav).toContain('aria-controls={controls}');
    expect(nav).toContain('More calculators (');
    expect(nav).toContain('More (');
    expect(nav).toContain('Start here');
    expect(nav).toContain('from More');
    expect(nav).toContain('ArrowRight');
    expect(nav).toContain('ArrowLeft');
    expect(menu).toContain('role="menu"');
    expect(menu).toContain('ArrowDown');
    expect(menu).toContain('ArrowUp');
    expect(menu).toContain("'Escape'");
    expect(menu).toContain('mousedown');
    expect(sheet).toContain('role="dialog"');
    expect(sheet).toContain('aria-modal="true"');
    expect(sheet).toContain('data-lo-sheet-close');
    expect(sheet).toContain("event.key === 'Escape'");
    expect(sheet).toContain("event.key !== 'Tab'");
    expect(groups).toContain('minHeight: 48');
    expect(groups).toContain('calculator.description');
  });

  it('switches to the mobile pattern below md because four tabs would clip at sm', () => {
    const model = read('lib/lo/calculatorNav.ts');
    const nav = read('components/lo/LoCalculatorNav.tsx');
    expect(LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT).toBe('md');
    expect(model).toContain('768px');
    expect(model).toContain('nothing is clipped');
    expect(nav).toContain('LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT');
    expect(read('components/mui/calculator/StickyResultBar.tsx')).toContain("display: { xs: 'flex', sm: 'none' }");
  });

  it('keeps the illustration label and compliance footer around the calculator', () => {
    const view = read('components/lo/LoPageView.tsx');
    const page = read('app/lo/[slug]/page.tsx');
    const frame = read('components/lo/LoCalculatorFrame.tsx');
    const label = view.indexOf('<LoShellIllustrationLabel');
    const workspace = view.indexOf('<LoCalculatorWorkspace');
    const footer = view.indexOf('<LoComplianceFooter');
    expect(label).toBeGreaterThan(-1);
    expect(view).toContain('Plan your numbers');
    expect(view).not.toContain('Estimates only. Not a loan offer, pre-approval, or commitment to lend.');
    expect(workspace).toBeGreaterThan(label);
    expect(footer).toBeGreaterThan(workspace);
    expect(frame.indexOf('<LoIllustrationLabel')).toBeGreaterThan(-1);
    expect(frame.indexOf('<Box data-pdf-capture')).toBeGreaterThan(frame.indexOf('<LoIllustrationLabel'));
    expect(read('lib/lo/loadLoPage.ts')).toContain('loadLoCalculatorPicks');
    expect(page).toContain('picks={model.picks}');
  });

  it('shows the setup hint only in the editor preview', () => {
    const nav = read('components/lo/LoCalculatorNav.tsx');
    const workspace = read('components/lo/LoCalculatorWorkspace.tsx');
    const page = read('app/lo/[slug]/page.tsx');
    expect(nav).not.toContain('Your first 4 picks show as tabs');
    expect(workspace).toContain('editorHint && model.showMore');
    expect(workspace).toContain('Your first 4 picks show as tabs');
    expect(page).not.toContain('editorHint');
    expect(navSource.toLowerCase()).not.toContain('your rate');
    expect(navSource.toLowerCase()).not.toContain('get this payment');
    expect(navSource).not.toContain('guaranteed');
    expect(navSource).not.toContain('you are approved');
    expect(navSource).not.toContain('will close');
    expect(navSource).not.toContain('—');
    expect(navSource).not.toContain('–');
    expect(groupCalculators([])).toEqual([]);
  });
});
