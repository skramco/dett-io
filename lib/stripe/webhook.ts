import {
  applySubscriptionSnapshot,
  linkFromCheckoutSession,
  resolveBillingProfileId,
  snapshotFromSubscription,
  type BillingRepository,
  type StripeSubscriptionShape,
} from '@/lib/stripe/billing';

const SUBSCRIPTION_EVENTS = new Set([
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
]);

export interface StripeEventShape {
  type?: string;
  created?: number;
  data?: { object?: unknown };
}

export interface StripeWebhookDeps {
  webhookSecret: string | null;
  /** False when the database client is unavailable. Signature checks still run. */
  ready: boolean;
  constructEvent: (payload: string, signature: string, secret: string) => StripeEventShape;
  retrieveSubscription: (id: string) => Promise<StripeSubscriptionShape>;
  repo: BillingRepository;
}

function json(body: { ok: false } | { received: true }, status: number): Response {
  return Response.json(body, { status });
}

/**
 * Verifies the Stripe signature, then records subscription status.
 * Unsigned, ignored, and unknown events do not write. The raw body is not logged.
 */
export async function handleStripeWebhook(request: Request, deps: StripeWebhookDeps): Promise<Response> {
  if (!deps.webhookSecret) return json({ ok: false }, 503);
  const payload = await request.text();
  const signature = request.headers.get('stripe-signature');
  if (!signature) return json({ ok: false }, 400);
  let event: StripeEventShape;
  try {
    event = deps.constructEvent(payload, signature, deps.webhookSecret);
  } catch {
    return json({ ok: false }, 400);
  }
  if (!deps.ready) return json({ ok: false }, 503);
  try {
    await dispatchStripeEvent(event, deps);
  } catch {
    return json({ ok: false }, 500);
  }
  return json({ received: true }, 200);
}

export async function dispatchStripeEvent(
  event: StripeEventShape,
  deps: Pick<StripeWebhookDeps, 'repo' | 'retrieveSubscription'>,
): Promise<'updated' | 'ignored'> {
  const created = typeof event.created === 'number' && Number.isFinite(event.created) ? event.created : 0;
  if (event.type === 'checkout.session.completed') {
    const link = linkFromCheckoutSession(event.data?.object);
    if (!link?.subscriptionId) return 'ignored';
    const subscription = snapshotFromSubscription(await deps.retrieveSubscription(link.subscriptionId));
    if (!subscription) return 'ignored';
    return applySubscriptionSnapshot(
      deps.repo,
      {
        ...subscription,
        ownerUserId: subscription.ownerUserId ?? link.ownerUserId,
        customerId: subscription.customerId ?? link.customerId,
      },
      created,
      link.profileId,
    );
  }
  if (!event.type || !SUBSCRIPTION_EVENTS.has(event.type)) return 'ignored';
  const snapshot = snapshotFromSubscription(event.data?.object, event.type === 'customer.subscription.deleted');
  if (!snapshot) return 'ignored';
  const profileId = await resolveBillingProfileId(deps.repo, snapshot);
  if (!profileId) return 'ignored';
  return applySubscriptionSnapshot(deps.repo, snapshot, created, profileId);
}
