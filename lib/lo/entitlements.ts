import {
  CATALOG_CALCULATOR_COUNT,
  INCLUDED_CALCULATORS,
  type CalculatorAddon,
  type ResolvedLoPlan,
} from '@/lib/lo/editorPlan';
import { AFFORDABILITY_CALCULATOR_SLUG, type LoCalculatorPick } from '@/lib/lo/profile';

export interface CalculatorAllowance {
  /** False for billing-exempt pages and for drafts that are not subscribed yet. */
  enforce: boolean;
  maxPicks: number;
}

export function maxCalculatorPicks(input: {
  billingExempt: boolean;
  subscriptionActive: boolean;
  addon: CalculatorAddon;
  extraQuantity: number;
}): number {
  if (input.billingExempt || !input.subscriptionActive) return CATALOG_CALCULATOR_COUNT;
  if (input.addon === 'all') return CATALOG_CALCULATOR_COUNT;
  if (input.addon === 'each') return INCLUDED_CALCULATORS + Math.max(0, input.extraQuantity);
  return INCLUDED_CALCULATORS;
}

export function calculatorAllowance(input: {
  billingExempt: boolean;
  subscriptionActive: boolean;
  addon: CalculatorAddon;
  extraQuantity: number;
}): CalculatorAllowance {
  const maxPicks = maxCalculatorPicks(input);
  return {
    enforce: !input.billingExempt && input.subscriptionActive,
    maxPicks,
  };
}

/**
 * Keeps the first picks in saved order, with Affordability first.
 * Dropping back to 4 keeps sort_order 0 through 3.
 */
export function trimCalculatorPicks(picks: readonly LoCalculatorPick[], maxPicks: number): LoCalculatorPick[] {
  const ordered = [...picks].sort(
    (a, b) => a.sort_order - b.sort_order || a.calculator_slug.localeCompare(b.calculator_slug),
  );
  const affordability = ordered.find((pick) => pick.calculator_slug === AFFORDABILITY_CALCULATOR_SLUG);
  const rest = ordered.filter((pick) => pick.calculator_slug !== AFFORDABILITY_CALCULATOR_SLUG);
  const kept = [...(affordability ? [affordability] : []), ...rest].slice(0, Math.max(0, maxPicks));
  return kept.map((pick, index) => ({ calculator_slug: pick.calculator_slug, sort_order: index }));
}

/** Saved order, trimmed to the plan. Affordability stays first. The slug list is already ordered. */
export function picksForResolvedPlan(picks: readonly LoCalculatorPick[], plan: ResolvedLoPlan): LoCalculatorPick[] {
  return trimCalculatorPicks(
    picks,
    maxCalculatorPicks({
      billingExempt: false,
      subscriptionActive: true,
      addon: plan.addon,
      extraQuantity: plan.extraQuantity,
    }),
  );
}

/** Remove branding hides the Powered by line only. Exempt pages always show it. */
export function showPoweredBy(input: { billingExempt: boolean; hidePoweredBy: boolean }): boolean {
  if (input.billingExempt) return true;
  return input.hidePoweredBy !== true;
}
