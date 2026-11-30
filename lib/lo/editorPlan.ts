/** Sample plan figures from the v2 setup mockup. Not a price list and not billed. */

export type BillingPeriod = 'monthly' | 'annual';
export type CalculatorAddon = 'none' | 'each' | 'all';

export const INCLUDED_CALCULATORS = 4;
export const SAMPLE_EXTRA_EACH = 1;
export const SAMPLE_EXTRA_ALL = 3;
export const SAMPLE_BASE_MONTH = 5;
export const SAMPLE_BASE_YEAR = 54;
export const SAMPLE_NO_BRAND = 20;
export const SAMPLE_PAGE_COST = 0.25;
export const SAMPLE_OPENING_CREDIT = 20;
export const SAMPLE_TOP_UP_AT = 15;
export const SAMPLE_TOP_UP_AMOUNT = 20;
export const SAMPLE_TAG = 'SAMPLE · NOT FINAL';

export const BASE_PLAN_INCLUDED = [
  'One LO page at dett.io/lo/your-name',
  '4 calculators from the full list of 16',
  'Your photo, logo and brand color',
  'Call, Email and Get pre-approved buttons',
  'Save and share for borrowers',
  'Opt-in lead delivery by email',
  'Dashboard and analytics',
  'Dett.io branding on ("Powered by Dett.io")',
] as const;

export function extraCalculatorCount(pickCount: number): number {
  return Math.max(0, pickCount - INCLUDED_CALCULATORS);
}

export function sampleExtraCost(addon: CalculatorAddon, pickCount: number): number {
  if (addon === 'all') return SAMPLE_EXTRA_ALL;
  if (addon === 'each') return extraCalculatorCount(pickCount) * SAMPLE_EXTRA_EACH;
  return 0;
}

export function sampleAddonMonthly(addon: CalculatorAddon, pickCount: number, removeBranding: boolean): number {
  return sampleExtraCost(addon, pickCount) + (removeBranding ? SAMPLE_NO_BRAND : 0);
}

export function sampleDueToday(args: {
  billing: BillingPeriod;
  addon: CalculatorAddon;
  pickCount: number;
  removeBranding: boolean;
}): { subscription: number; credits: number; total: number; addonsMonthly: number } {
  const addonsMonthly = sampleAddonMonthly(args.addon, args.pickCount, args.removeBranding);
  const subscription = args.billing === 'annual' ? SAMPLE_BASE_YEAR + addonsMonthly : SAMPLE_BASE_MONTH + addonsMonthly;
  return {
    subscription,
    credits: SAMPLE_OPENING_CREDIT,
    total: subscription + SAMPLE_OPENING_CREDIT,
    addonsMonthly,
  };
}

/** Display preference only. Does not remove saved calculators. */
export function suggestCalculatorAddon(pickCount: number): CalculatorAddon {
  const extra = extraCalculatorCount(pickCount);
  if (extra >= 3) return 'all';
  if (extra > 0) return 'each';
  return 'none';
}

export function sampleMoney(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
