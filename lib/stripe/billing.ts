import type { BillingPeriod, CalculatorAddon, ResolvedLoPlan } from '@/lib/lo/editorPlan';
import { planFromMetadata } from '@/lib/stripe/plan';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUS = /^[a-z_]{1,40}$/;
const STRIPE_ID = /^[A-Za-z0-9_]{1,255}$/;

export interface LoBillingRecord {
  profile_id: string;
  owner_user_id: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  last_event_created: number;
  billing_period: BillingPeriod;
  calculator_addon: CalculatorAddon;
  extra_calculator_qty: number;
  remove_branding: boolean;
  auto_top_up: boolean;
  stripe_payment_method_id: string | null;
  top_up_failed: boolean;
  top_up_started_at: string | null;
  pending_top_up_intent: string | null;
}

export interface BillingRepository {
  /** undefined when no profile exists. null when the profile is unclaimed. */
  profileOwner(profileId: string): Promise<string | null | undefined>;
  getByProfileId(profileId: string): Promise<LoBillingRecord | null>;
  findBySubscriptionId(subscriptionId: string): Promise<LoBillingRecord | null>;
  findByCustomerId(customerId: string): Promise<LoBillingRecord | null>;
  save(record: LoBillingRecord): Promise<void>;
}

export interface StripeSubscriptionShape {
  id?: string;
  status?: string;
  created?: number;
  customer?: string | { id?: string } | null;
  cancel_at_period_end?: boolean;
  metadata?: Record<string, string> | null;
  current_period_start?: number;
  current_period_end?: number;
  default_payment_method?: string | { id?: string } | null;
  items?: {
    data?: Array<{
      id?: string;
      quantity?: number;
      price?: string | { id?: string } | null;
      current_period_start?: number;
      current_period_end?: number;
    }>;
  };
}

export interface StripeCheckoutSessionShape {
  id?: string;
  mode?: string;
  payment_status?: string;
  client_reference_id?: string | null;
  customer?: string | { id?: string } | null;
  subscription?: string | { id?: string } | null;
  metadata?: Record<string, string> | null;
}

export interface BillingUpdate {
  profileId: string;
  ownerUserId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  eventCreated: number;
  /** Present when this event carries a v2 plan. Omitted events keep the stored plan. */
  plan?: ResolvedLoPlan | null;
  paymentMethodId?: string | null;
}

export interface CheckoutLink {
  profileId: string;
  ownerUserId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  sessionId: string | null;
  paymentStatus: string | null;
  metadata: Record<string, string>;
}

export interface SubscriptionSnapshot {
  subscriptionId: string;
  customerId: string | null;
  ownerUserId: string | null;
  profileId: string | null;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  created: number;
  plan: ResolvedLoPlan | null;
  paymentMethodId: string | null;
  items: Array<{ id: string; priceId: string; quantity: number }>;
}

function idOf(value: string | { id?: string } | null | undefined): string | null {
  if (typeof value === 'string') return stripeId(value);
  if (value && typeof value === 'object' && typeof value.id === 'string') return stripeId(value.id);
  return null;
}

function stripeId(value: string): string | null {
  const trimmed = value.trim();
  return STRIPE_ID.test(trimmed) ? trimmed : null;
}

function profileIdOf(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return UUID.test(trimmed) ? trimmed : null;
}

function unixToIso(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return new Date(value * 1000).toISOString();
}

export function linkFromCheckoutSession(session: unknown): CheckoutLink | null {
  if (!session || typeof session !== 'object') return null;
  const record = session as StripeCheckoutSessionShape;
  if (record.mode !== 'subscription') return null;
  const profileId = profileIdOf(record.metadata?.profile_id) ?? profileIdOf(record.client_reference_id);
  if (!profileId) return null;
  return {
    profileId,
    ownerUserId: profileIdOf(record.metadata?.owner_user_id),
    customerId: idOf(record.customer),
    subscriptionId: idOf(record.subscription),
    sessionId: stripeId(record.id ?? ''),
    paymentStatus: typeof record.payment_status === 'string' ? record.payment_status : null,
    metadata: record.metadata ?? {},
  };
}

export function snapshotFromSubscription(subscription: unknown, deleted = false): SubscriptionSnapshot | null {
  if (!subscription || typeof subscription !== 'object') return null;
  const record = subscription as StripeSubscriptionShape;
  const subscriptionId = stripeId(record.id ?? '');
  if (!subscriptionId) return null;
  const status = deleted && !record.status ? 'canceled' : record.status;
  if (!status || !STATUS.test(status)) return null;
  const item = record.items?.data?.[0];
  const items = (record.items?.data ?? []).flatMap((entry) => {
    const id = stripeId(entry.id ?? '');
    const priceId = idOf(entry.price);
    if (!id || !priceId) return [];
    const quantity = typeof entry.quantity === 'number' && entry.quantity > 0 ? entry.quantity : 1;
    return [{ id, priceId, quantity }];
  });
  return {
    subscriptionId,
    customerId: idOf(record.customer),
    ownerUserId: profileIdOf(record.metadata?.owner_user_id),
    profileId: profileIdOf(record.metadata?.profile_id),
    status,
    currentPeriodStart: unixToIso(record.current_period_start ?? item?.current_period_start),
    currentPeriodEnd: unixToIso(record.current_period_end ?? item?.current_period_end),
    cancelAtPeriodEnd: record.cancel_at_period_end === true,
    created: typeof record.created === 'number' && Number.isFinite(record.created) ? record.created : 0,
    plan: planFromMetadata(record.metadata),
    paymentMethodId: idOf(record.default_payment_method),
    items,
  };
}

export async function resolveBillingProfileId(
  repo: BillingRepository,
  snapshot: SubscriptionSnapshot,
): Promise<string | null> {
  if (snapshot.profileId) return snapshot.profileId;
  const bySubscription = await repo.findBySubscriptionId(snapshot.subscriptionId);
  if (bySubscription) return bySubscription.profile_id;
  if (!snapshot.customerId) return null;
  const byCustomer = await repo.findByCustomerId(snapshot.customerId);
  return byCustomer?.profile_id ?? null;
}

/**
 * Writes one subscription snapshot. Older Stripe events do not replace a
 * newer status. Unknown profiles and mismatched owners are ignored.
 */
export async function applyBillingUpdate(
  repo: BillingRepository,
  update: BillingUpdate,
): Promise<'updated' | 'ignored'> {
  if (!profileIdOf(update.profileId) || !STATUS.test(update.status)) return 'ignored';
  if (!Number.isFinite(update.eventCreated)) return 'ignored';
  const owner = await repo.profileOwner(update.profileId);
  if (owner === undefined) return 'ignored';
  if (update.ownerUserId && owner && update.ownerUserId !== owner) return 'ignored';
  const existing = await repo.getByProfileId(update.profileId);
  if (existing && existing.last_event_created > update.eventCreated) return 'ignored';
  const plan = update.plan === undefined ? null : update.plan;
  await repo.save({
    profile_id: update.profileId,
    owner_user_id: owner,
    stripe_customer_id: update.customerId ?? existing?.stripe_customer_id ?? null,
    stripe_subscription_id: update.subscriptionId ?? existing?.stripe_subscription_id ?? null,
    status: update.status,
    current_period_start: update.currentPeriodStart ?? existing?.current_period_start ?? null,
    current_period_end: update.currentPeriodEnd ?? existing?.current_period_end ?? null,
    cancel_at_period_end: update.cancelAtPeriodEnd,
    last_event_created: update.eventCreated,
    billing_period: plan?.billing ?? existing?.billing_period ?? 'monthly',
    calculator_addon: plan?.addon ?? existing?.calculator_addon ?? 'none',
    extra_calculator_qty: plan?.extraQuantity ?? existing?.extra_calculator_qty ?? 0,
    remove_branding: plan?.removeBranding ?? existing?.remove_branding ?? false,
    // Legacy column. ENG-676 replaced credits and auto top-up with per-flyer pricing.
    auto_top_up: false,
    stripe_payment_method_id: update.paymentMethodId ?? existing?.stripe_payment_method_id ?? null,
    top_up_failed: existing?.top_up_failed ?? false,
    top_up_started_at: existing?.top_up_started_at ?? null,
    pending_top_up_intent: existing?.pending_top_up_intent ?? null,
  });
  return 'updated';
}

export async function applySubscriptionSnapshot(
  repo: BillingRepository,
  snapshot: SubscriptionSnapshot,
  eventCreated: number,
  profileId: string,
): Promise<'updated' | 'ignored'> {
  return applyBillingUpdate(repo, {
    profileId,
    ownerUserId: snapshot.ownerUserId,
    customerId: snapshot.customerId,
    subscriptionId: snapshot.subscriptionId,
    status: snapshot.status,
    currentPeriodStart: snapshot.currentPeriodStart,
    currentPeriodEnd: snapshot.currentPeriodEnd,
    cancelAtPeriodEnd: snapshot.cancelAtPeriodEnd,
    eventCreated,
    plan: snapshot.plan,
    paymentMethodId: snapshot.paymentMethodId,
  });
}
