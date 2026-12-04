/** Locked Dett.io LO page prices. Stripe Price ids live in env vars, not here. */
export const SOLO_PLAN_NAME = 'Solo Originator';

export type BillingPeriod = 'monthly' | 'annual';
export type CalculatorAddon = 'none' | 'each' | 'all';

export const INCLUDED_CALCULATORS = 4;
export const EXTRA_CALCULATOR_CAP = 12;
export const CATALOG_CALCULATOR_COUNT = 16;
/** At this many extras, per-calculator billing switches to the all-extras price. */
export const EXTRA_AUTO_SWITCH_AT = 3;

export const BASE_MONTH_DOLLARS = 5;
export const BASE_YEAR_DOLLARS = 54;
export const EXTRA_EACH_DOLLARS = 1;
export const EXTRA_ALL_DOLLARS = 3;
export const REMOVE_BRAND_DOLLARS = 20;
/** Price of one property flyer after the free ones are used. */
export const PAGE_COST_DOLLARS = 2;
/** Credit spent on one flyer after the free ones. 100 cents = $1. */
export const PAGE_COST_CENTS = 200;
/** One credit pack, bought on Stripe Checkout. Covers CREDIT_PACK_FLYERS flyers. */
export const CREDIT_PACK_DOLLARS = 20;
export const CREDIT_PACK_CENTS = 2000;
export const CREDIT_PACK_FLYERS = CREDIT_PACK_CENTS / PAGE_COST_CENTS;
/** Free flyers per NMLS ID, for the life of that NMLS ID. Never per account or email. */
export const FREE_FLYERS_PER_NMLS = 2;
export const PROPERTY_PAGE_LIFE_DAYS = 45;
/** Calculators on a free page. The LO picks which one. */
export const FREE_CALCULATORS = 1;

export const FREE_PLAN_INCLUDED = [
  'One NMLS-approved page at dett.io/lo/your-name',
  'Your photo and name',
  'Call, Email and Get pre-approved buttons',
  '1 calculator of your choice from the full list of 16',
  'QR codes for your page and your flyers',
  'Page visits for the last 30 days',
  '"Powered by Dett.io" footer link (always on)',
] as const;


export const BASE_PLAN_INCLUDED = [
  'One LO page at dett.io/lo/your-name',
  '4 calculators from the full list of 16',
  'Your photo, logo and brand color',
  'Call, Email and Get pre-approved buttons',
  'Save and share for borrowers',
  'Opt-in lead delivery by email',
  'Full analytics: trends, calculator use, leads, QR and flyer scans',
  'QR codes for your page and each property flyer',
  `Property flyers: first ${FREE_FLYERS_PER_NMLS} free, then $${PAGE_COST_DOLLARS} each from credits`,
  '"Powered by Dett.io" footer link (remove for $20/mo)',
] as const;

export function extraCalculatorCount(pickCount: number): number {
  return Math.max(0, pickCount - INCLUDED_CALCULATORS);
}

export function extraCalculatorCost(addon: CalculatorAddon, pickCount: number): number {
  if (addon === 'all') return EXTRA_ALL_DOLLARS;
  if (addon === 'each') return extraCalculatorCount(pickCount) * EXTRA_EACH_DOLLARS;
  return 0;
}

export function addonMonthly(addon: CalculatorAddon, pickCount: number, removeBranding: boolean): number {
  return extraCalculatorCost(addon, pickCount) + (removeBranding ? REMOVE_BRAND_DOLLARS : 0);
}

export function planDueToday(args: {
  billing: BillingPeriod;
  addon: CalculatorAddon;
  pickCount: number;
  removeBranding: boolean;
}): { subscription: number; total: number; addonsMonthly: number } {
  const addonsMonthly = addonMonthly(args.addon, args.pickCount, args.removeBranding);
  const subscription = args.billing === 'annual' ? BASE_YEAR_DOLLARS + addonsMonthly : BASE_MONTH_DOLLARS + addonsMonthly;
  return { subscription, total: subscription, addonsMonthly };
}

/**
 * Display default before a subscription exists.
 * Three or more extras prefer the all-extras price.
 */
export function suggestCalculatorAddon(pickCount: number): CalculatorAddon {
  const extra = extraCalculatorCount(pickCount);
  if (extra >= EXTRA_AUTO_SWITCH_AT) return 'all';
  if (extra > 0) return 'each';
  return 'none';
}

export function planMoney(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export interface ResolvedLoPlan {
  billing: BillingPeriod;
  addon: CalculatorAddon;
  extraQuantity: number;
  removeBranding: boolean;
}

/**
 * Billed plan for a requested add-on and the current pick count.
 * Per-calculator billing switches to all extras at 3. A per-calculator
 * request with no extras bills as none. Choosing all extras stays all
 * even when fewer than 3 extras are selected. Choosing none does not
 * auto-upgrade; the caller trims picks to the included 4.
 */
export function resolveLoPlan(input: {
  billing: BillingPeriod;
  addon: CalculatorAddon;
  pickCount: number;
  removeBranding: boolean;
}): ResolvedLoPlan {
  const extras = extraCalculatorCount(input.pickCount);
  let addon = input.addon;
  if (addon === 'each' && extras >= EXTRA_AUTO_SWITCH_AT) addon = 'all';
  if (addon === 'each' && extras === 0) addon = 'none';
  return {
    billing: input.billing,
    addon,
    extraQuantity: addon === 'each' ? extras : 0,
    removeBranding: input.removeBranding === true,
  };
}
