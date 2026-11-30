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
  items?: {
    data?: Array<{
      current_period_start?: number;
      current_period_end?: number;
    }>;
  };
}

export interface StripeCheckoutSessionShape {
  mode?: string;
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
}

export interface CheckoutLink {
  profileId: string;
  ownerUserId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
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
  });
}
