import type Stripe from 'stripe';
import {
  resolveLoPlan,
  type BillingPeriod,
  type CalculatorAddon,
  type ResolvedLoPlan,
} from '@/lib/lo/editorPlan';
import type { StripePriceCatalog } from '@/lib/stripe/env';

const PERIODS = new Set<BillingPeriod>(['monthly', 'annual']);
const ADDONS = new Set<CalculatorAddon>(['none', 'each', 'all']);

export interface ExistingSubscriptionItem {
  id: string;
  priceId: string;
  quantity: number;
}

export interface SubscriptionItemChange {
  id?: string;
  price?: string;
  quantity?: number;
  deleted?: boolean;
}

export function planMetadata(plan: ResolvedLoPlan, calculatorSlugs: readonly string[]): Record<string, string> {
  return {
    billing_period: plan.billing,
    calculator_addon: plan.addon,
    extra_qty: String(plan.extraQuantity),
    remove_branding: plan.removeBranding ? '1' : '0',
    calculators: calculatorSlugs.join(','),
  };
}

export function planFromMetadata(metadata: Record<string, string> | null | undefined): ResolvedLoPlan | null {
  if (!metadata) return null;
  const billing = metadata.billing_period;
  const addon = metadata.calculator_addon;
  if (!billing || !addon || !PERIODS.has(billing as BillingPeriod) || !ADDONS.has(addon as CalculatorAddon)) return null;
  const extraQuantity = Number(metadata.extra_qty ?? '0');
  if (!Number.isInteger(extraQuantity) || extraQuantity < 0 || extraQuantity > 12) return null;
  return {
    billing: billing as BillingPeriod,
    addon: addon as CalculatorAddon,
    extraQuantity,
    removeBranding: metadata.remove_branding === '1',
  };
}

export function calculatorsFromMetadata(metadata: Record<string, string> | null | undefined): string[] {
  const raw = metadata?.calculators ?? '';
  if (!raw.trim()) return [];
  return raw.split(',').map((slug) => slug.trim()).filter(Boolean);
}

/** Recurring Checkout line items. Flyers are charged one at a time, not at checkout. */
export function recurringLineItems(plan: ResolvedLoPlan, catalog: StripePriceCatalog): Stripe.Checkout.SessionCreateParams.LineItem[] {
  const items: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    { price: plan.billing === 'annual' ? catalog.baseAnnual : catalog.baseMonthly, quantity: 1 },
  ];
  if (plan.addon === 'all') items.push({ price: catalog.allExtras, quantity: 1 });
  if (plan.addon === 'each' && plan.extraQuantity > 0) {
    items.push({ price: catalog.extraCalculator, quantity: plan.extraQuantity });
  }
  if (plan.removeBranding) items.push({ price: catalog.removeBranding, quantity: 1 });
  return items;
}

export function checkoutLineItems(
  plan: ResolvedLoPlan,
  catalog: StripePriceCatalog,
): Stripe.Checkout.SessionCreateParams.LineItem[] {
  return recurringLineItems(plan, catalog);
}

export function desiredSubscriptionItems(plan: ResolvedLoPlan, catalog: StripePriceCatalog): ExistingSubscriptionItem[] {
  return recurringLineItems(plan, catalog).map((item, index) => ({
    id: `desired_${index}`,
    priceId: item.price ?? '',
    quantity: item.quantity ?? 1,
  }));
}

/**
 * Stripe's standard proration. Creates proration invoice items and does not
 * refund the card. Flyer charges are not part of this call.
 */
export const STRIPE_PRORATION_BEHAVIOR = 'create_prorations' as const;

export function subscriptionItemChanges(
  existing: readonly ExistingSubscriptionItem[],
  desired: readonly { priceId: string; quantity: number }[],
): SubscriptionItemChange[] {
  const desiredByPrice = new Map(desired.map((item) => [item.priceId, item]));
  const changes: SubscriptionItemChange[] = [];
  const seen = new Set<string>();
  for (const item of existing) {
    const next = desiredByPrice.get(item.priceId);
    if (!next) {
      changes.push({ id: item.id, deleted: true });
      continue;
    }
    seen.add(item.priceId);
    if (next.quantity !== item.quantity) changes.push({ id: item.id, quantity: next.quantity });
  }
  for (const item of desired) {
    if (!seen.has(item.priceId)) changes.push({ price: item.priceId, quantity: item.quantity });
  }
  return changes;
}

/** Annual base plus monthly add-ons need flexible billing. Monthly-only does not. */
export function needsFlexibleBilling(plan: ResolvedLoPlan): boolean {
  if (plan.billing !== 'annual') return false;
  return plan.addon === 'all' || plan.extraQuantity > 0 || plan.removeBranding;
}

export function selectionFromBody(body: Record<string, unknown>, pickCount: number): ResolvedLoPlan | null {
  const billing = body.billing;
  const addon = body.addon;
  if (billing !== 'monthly' && billing !== 'annual') return null;
  if (addon !== 'none' && addon !== 'each' && addon !== 'all') return null;
  if (typeof body.removeBranding !== 'boolean') return null;
  return resolveLoPlan({
    billing,
    addon,
    pickCount,
    removeBranding: body.removeBranding,
  });
}
