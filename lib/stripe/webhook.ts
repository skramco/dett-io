import { editorPicksFromList } from '@/lib/lo/editor';
import { picksForResolvedPlan } from '@/lib/lo/entitlements';
import { BASE_MONTH_DOLLARS, INCLUDED_CALCULATORS, addonMonthly, autoRenewalTerms, type CalculatorAddon } from '@/lib/lo/editorPlan';
import type { LoCalculatorPick } from '@/lib/lo/profile';
import {
  applySubscriptionSnapshot,
  linkFromCheckoutSession,
  resolveBillingProfileId,
  snapshotFromSubscription,
  type BillingRepository,
  type StripeCheckoutSessionShape,
  type StripeSubscriptionShape,
} from '@/lib/stripe/billing';
import { calculatorsFromMetadata, planFromMetadata } from '@/lib/stripe/plan';
import {
  creditPackGrantFromSession,
  invoicePaymentFromEvent,
  type CreditPackGrant,
  type InvoicePayment,
} from '@/lib/stripe/creditPack';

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
  /** Replaces picks with the entitled list. Billing-exempt profiles are not sent here. */
  replacePicks?: (profileId: string, picks: readonly LoCalculatorPick[]) => Promise<void>;
  /** Adds a paid credit pack to the ledger and records the payment. Idempotent. */
  grantCreditPack?: (grant: CreditPackGrant) => Promise<void>;
  /** Records a paid subscription invoice for the admin page. Idempotent. */
  recordInvoice?: (payment: InvoicePayment, profileId: string) => Promise<void>;
  /** Emails the automatic renewal terms after a paid plan starts. Best effort. */
  sendRenewalConfirmation?: (to: string, terms: string) => Promise<void>;
}

/** Renewal terms for a resolved plan, the same text shown above checkout. */
export function renewalTermsForPlan(plan: { billing: 'monthly' | 'annual'; addon: CalculatorAddon; extraQuantity: number; removeBranding: boolean }): string {
  const pickCount = INCLUDED_CALCULATORS + plan.extraQuantity;
  const monthly = BASE_MONTH_DOLLARS + addonMonthly(plan.addon, pickCount, plan.removeBranding);
  return autoRenewalTerms(plan.billing, monthly);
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
  deps: Pick<
    StripeWebhookDeps,
    'repo' | 'retrieveSubscription' | 'replacePicks' | 'grantCreditPack' | 'recordInvoice' | 'sendRenewalConfirmation'
  >,
): Promise<'updated' | 'ignored'> {
  const created = typeof event.created === 'number' && Number.isFinite(event.created) ? event.created : 0;
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const grant = creditPackGrantFromSession(event.data?.object);
    if (grant) {
      if (!deps.grantCreditPack) return 'ignored';
      const owner = await deps.repo.profileOwner(grant.profileId);
      if (owner === undefined || (grant.ownerUserId && owner !== grant.ownerUserId)) return 'ignored';
      await deps.grantCreditPack(grant);
      return 'updated';
    }
  }
  if (event.type === 'invoice.paid') {
    const payment = invoicePaymentFromEvent(event.data?.object);
    if (!payment || !deps.recordInvoice) return 'ignored';
    const bySubscription = payment.subscriptionId ? await deps.repo.findBySubscriptionId(payment.subscriptionId) : null;
    const byCustomer = !bySubscription && payment.customerId ? await deps.repo.findByCustomerId(payment.customerId) : null;
    const profileId = bySubscription?.profile_id ?? byCustomer?.profile_id ?? null;
    if (!profileId) return 'ignored';
    await deps.recordInvoice(payment, profileId);
    return 'updated';
  }
  if (event.type === 'checkout.session.completed') {
    const link = linkFromCheckoutSession(event.data?.object);
    if (!link?.subscriptionId) return 'ignored';
    const session = (event.data?.object ?? null) as StripeCheckoutSessionShape | null;
    const sessionPlan = planFromMetadata(session?.metadata);
    const subscription = snapshotFromSubscription(await deps.retrieveSubscription(link.subscriptionId));
    if (!subscription) return 'ignored';
    const result = await applySubscriptionSnapshot(
      deps.repo,
      {
        ...subscription,
        ownerUserId: subscription.ownerUserId ?? link.ownerUserId,
        customerId: subscription.customerId ?? link.customerId,
        plan: sessionPlan ?? subscription.plan,
      },
      created,
      link.profileId,
    );
    const plan = sessionPlan ?? subscription.plan;
    if (
      result === 'updated' &&
      plan &&
      deps.replacePicks &&
      session?.metadata &&
      Object.prototype.hasOwnProperty.call(session.metadata, 'calculators')
    ) {
      const parsed = editorPicksFromList(calculatorsFromMetadata(session.metadata));
      const picks = parsed.ok ? parsed.picks : [];
      await deps.replacePicks(link.profileId, picksForResolvedPlan(picks, plan));
    }
    const email = (session as { customer_details?: { email?: string | null } | null } | null)?.customer_details?.email;
    if (result === 'updated' && plan && email && deps.sendRenewalConfirmation) {
      await deps.sendRenewalConfirmation(email, renewalTermsForPlan(plan)).catch(() => undefined);
    }
    return result;
  }
  if (!event.type || !SUBSCRIPTION_EVENTS.has(event.type)) return 'ignored';
  const snapshot = snapshotFromSubscription(event.data?.object, event.type === 'customer.subscription.deleted');
  if (!snapshot) return 'ignored';
  const profileId = await resolveBillingProfileId(deps.repo, snapshot);
  if (!profileId) return 'ignored';
  return applySubscriptionSnapshot(deps.repo, snapshot, created, profileId);
}
