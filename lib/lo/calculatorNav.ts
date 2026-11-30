import {
  EMBED_CALCULATORS,
  getEmbedCalculator,
} from '@/lib/embed/catalog';
import { AFFORDABILITY_CALCULATOR_SLUG } from '@/lib/lo/profile';

/**
 * Desktop shows this many saved picks as tabs. Affordability is locked first,
 * so the other visible tabs are the next picks in saved order.
 */
export const LO_DESKTOP_TAB_COUNT = 4;

/**
 * Desktop tabs start at the theme `md` breakpoint (1024px in createDettTheme).
 *
 * The sticky result bar already hides at `sm` (768px). Four tabs plus
 * "More calculators (N)" do not fit there: Affordability with the Start here
 * badge, three long catalog short names, and the More control need about 880px.
 * Below `md` the page uses the mobile pattern (Affordability, the active
 * calculator, and More) so nothing is clipped. The sticky bar breakpoint
 * itself stays at `sm`.
 */
export const LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT = 'md' as const;

export interface LoPickInput {
  slug: string;
  sortOrder: number;
}

export interface LoNavCalculator {
  slug: string;
  /** Catalog short name, used on tabs. */
  name: string;
  description: string;
  category: string;
  sortOrder: number;
}

export interface LoNavTab {
  calculator: LoNavCalculator;
  /** True only for the extra desktop tab opened from More. */
  fromMore: boolean;
  startHere: boolean;
}

export interface LoNavGroup {
  category: string;
  calculators: LoNavCalculator[];
}

export interface LoCalculatorNavModel {
  /** Saved order, with Affordability locked first. Never rearranged by the active tab. */
  ordered: LoNavCalculator[];
  activeSlug: string;
  desktopTabs: LoNavTab[];
  /** Picks after the first four, in saved order. Stable when one of them is active. */
  desktopOverflow: LoNavCalculator[];
  desktopMenu: LoNavGroup[];
  mobilePills: LoNavTab[];
  mobileSheet: LoNavGroup[];
  /** False when the LO picked 4 or fewer calculators. */
  showMore: boolean;
  /** Desktop More count: picks that are not in the first four. */
  desktopMoreCount: number;
  /** Mobile More count: picks that are not currently shown as pills. */
  mobileMoreCount: number;
}

/** Category names in catalog order: Core, Comparison, Payoff, Qualification. */
export function catalogCategories(): string[] {
  const categories: string[] = [];
  for (const calculator of EMBED_CALCULATORS) {
    if (!categories.includes(calculator.category)) categories.push(calculator.category);
  }
  return categories;
}

/**
 * Saved order, unknown slugs dropped, duplicates dropped, Affordability locked first.
 * Input order is not mutated.
 */
export function toNavCalculators(picks: readonly LoPickInput[]): LoNavCalculator[] {
  const sorted = [...picks].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  const seen = new Set<string>();
  const ordered: LoNavCalculator[] = [];

  for (const pick of sorted) {
    if (seen.has(pick.slug)) continue;
    const calculator = getEmbedCalculator(pick.slug);
    if (!calculator) continue;
    seen.add(pick.slug);
    ordered.push({
      slug: calculator.slug,
      name: calculator.shortName,
      description: calculator.description,
      category: calculator.category,
      sortOrder: pick.sortOrder,
    });
  }

  const affordabilityIndex = ordered.findIndex((item) => item.slug === AFFORDABILITY_CALCULATOR_SLUG);
  if (affordabilityIndex > 0) {
    const [affordability] = ordered.splice(affordabilityIndex, 1);
    ordered.unshift(affordability);
  }

  return ordered;
}

/** Groups `picks` by catalog category. Empty categories are omitted. Order inside a group is the given order. */
export function groupCalculators(picks: readonly LoNavCalculator[]): LoNavGroup[] {
  const byCategory = new Map<string, LoNavCalculator[]>();
  for (const pick of picks) {
    const list = byCategory.get(pick.category);
    if (list) list.push(pick);
    else byCategory.set(pick.category, [pick]);
  }

  return catalogCategories()
    .filter((category) => byCategory.has(category))
    .map((category) => ({
      category,
      calculators: byCategory.get(category) ?? [],
    }));
}

function tabFor(calculator: LoNavCalculator, fromMore: boolean): LoNavTab {
  return {
    calculator,
    fromMore,
    startHere: calculator.slug === AFFORDABILITY_CALCULATOR_SLUG,
  };
}

/**
 * Desktop: first 4 picks as tabs, then More. An active pick outside those 4
 * is an extra fifth tab marked from More. The saved order is not changed.
 * Mobile, when More is shown: Affordability, the active calculator when it
 * is not Affordability, and More. The sheet lists every other pick.
 * Four or fewer picks: every pick is a tab and More is absent.
 */
export function buildLoCalculatorNav(
  picks: readonly LoNavCalculator[],
  activeSlug: string,
): LoCalculatorNavModel {
  const ordered = [...picks];
  const slugs = ordered.map((item) => item.slug);
  const active = slugs.includes(activeSlug)
    ? activeSlug
    : slugs.includes(AFFORDABILITY_CALCULATOR_SLUG)
      ? AFFORDABILITY_CALCULATOR_SLUG
      : (slugs[0] ?? AFFORDABILITY_CALCULATOR_SLUG);

  const primary = ordered.slice(0, LO_DESKTOP_TAB_COUNT);
  const desktopOverflow = ordered.slice(LO_DESKTOP_TAB_COUNT);
  const showMore = desktopOverflow.length > 0;
  const desktopTabs = primary.map((calculator) => tabFor(calculator, false));

  if (showMore && !primary.some((calculator) => calculator.slug === active)) {
    const overflowActive = desktopOverflow.find((calculator) => calculator.slug === active);
    if (overflowActive) desktopTabs.push(tabFor(overflowActive, true));
  }

  let mobilePills: LoNavTab[];
  let sheetPicks: LoNavCalculator[];

  if (!showMore) {
    mobilePills = ordered.map((calculator) => tabFor(calculator, false));
    sheetPicks = [];
  } else {
    const affordability =
      ordered.find((calculator) => calculator.slug === AFFORDABILITY_CALCULATOR_SLUG) ?? ordered[0];
    mobilePills = affordability ? [tabFor(affordability, false)] : [];
    if (affordability && active !== affordability.slug) {
      const activeCalculator = ordered.find((calculator) => calculator.slug === active);
      if (activeCalculator) mobilePills.push(tabFor(activeCalculator, false));
    }
    const shown = new Set(mobilePills.map((pill) => pill.calculator.slug));
    sheetPicks = ordered.filter((calculator) => !shown.has(calculator.slug));
  }

  return {
    ordered,
    activeSlug: active,
    desktopTabs,
    desktopOverflow,
    desktopMenu: groupCalculators(desktopOverflow),
    mobilePills,
    mobileSheet: groupCalculators(sheetPicks),
    showMore,
    desktopMoreCount: desktopOverflow.length,
    mobileMoreCount: sheetPicks.length,
  };
}

/** A hash is a calculator id only when the whole fragment is a catalog-style slug. */
export function parseCalculatorHash(hash: string): string | null {
  const trimmed = hash.trim();
  if (trimmed === '' || trimmed === '#') return null;
  const body = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (body.includes('&') || body.includes('=') || body.includes('?')) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(body);
  } catch {
    return null;
  }

  const slug = decoded.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return slug;
}

/** Affordability uses a clean URL. Every other calculator uses `#slug`. */
export function hashForCalculator(slug: string): string {
  if (slug === AFFORDABILITY_CALCULATOR_SLUG) return '';
  return `#${slug}`;
}

/**
 * Opens the hashed calculator when it is one of this LO's picks.
 * An empty hash, `#affordability`, an unknown slug, or a pick this LO
 * does not offer falls back to Affordability (or the first pick).
 */
export function resolveActiveCalculator(hash: string, pickedSlugs: readonly string[]): string {
  const requested = parseCalculatorHash(hash);
  if (requested && pickedSlugs.includes(requested)) return requested;
  if (pickedSlugs.includes(AFFORDABILITY_CALCULATOR_SLUG)) return AFFORDABILITY_CALCULATOR_SLUG;
  return pickedSlugs[0] ?? AFFORDABILITY_CALCULATOR_SLUG;
}

export function hrefForActiveCalculator(currentHref: string, slug: string): string {
  const url = new URL(currentHref, 'https://dett.io');
  return `${url.pathname}${url.search}${hashForCalculator(slug)}`;
}

/** Active calculator plus the URL that should be showing for it. */
export function syncedCalculatorLocation(
  currentHref: string,
  pickedSlugs: readonly string[],
): { slug: string; href: string } {
  const url = new URL(currentHref, 'https://dett.io');
  const slug = resolveActiveCalculator(url.hash, pickedSlugs);
  return { slug, href: hrefForActiveCalculator(url.href, slug) };
}

export function nextBoundedIndex(
  current: number,
  count: number,
  key: string,
  direction: { next: readonly string[]; previous: readonly string[] },
): number | null {
  if (count <= 0) return null;
  const bounded = Math.min(Math.max(current, 0), count - 1);
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (direction.next.includes(key)) return Math.min(count - 1, bounded + 1);
  if (direction.previous.includes(key)) return Math.max(0, bounded - 1);
  return null;
}
