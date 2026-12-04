import type Stripe from 'stripe';

/**
 * ENG-676 flyer credit packs. A one-time Stripe Checkout payment adds the
 * amount paid to lo_credit_ledger. Each flyer after the free ones spends
 * 200 cents. The Price lives in Stripe (STRIPE_PRICE_CREDIT_PACK).
 */
export const CREDIT_PACK_METADATA = 'flyers';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STRIPE_ID = /^[A-Za-z0-9_]{1,255}$/;

export interface CreditPackGrant {
  profileId: string;
  ownerUserId: string | null;
  sessionId: string;
  amountCents: number;
  currency: string;
  paidAt: string;
}

export interface CreditPackSessionShape {
  id?: string;
  mode?: string;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string | null;
  created?: number;
  client_reference_id?: string | null;
  metadata?: Record<string, string> | null;
}

function uuid(value: unknown): string | null {
  return typeof value === 'string' && UUID.test(value.trim()) ? value.trim() : null;
}

/** A paid credit-pack Checkout Session, or null for anything else. */
export function creditPackGrantFromSession(session: unknown): CreditPackGrant | null {
  if (!session || typeof session !== 'object') return null;
  const record = session as CreditPackSessionShape;
  if (record.mode !== 'payment' || record.payment_status !== 'paid') return null;
  if (record.metadata?.credit_pack !== CREDIT_PACK_METADATA) return null;
  const profileId = uuid(record.metadata?.profile_id) ?? uuid(record.client_reference_id);
  const sessionId = typeof record.id === 'string' && STRIPE_ID.test(record.id) ? record.id : null;
  const amount = record.amount_total;
  if (!profileId || !sessionId || typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0) return null;
  const created = typeof record.created === 'number' && Number.isFinite(record.created) ? record.created : null;
  return {
    profileId,
    ownerUserId: uuid(record.metadata?.owner_user_id),
    sessionId,
    amountCents: amount,
    currency: typeof record.currency === 'string' && record.currency ? record.currency : 'usd',
    paidAt: created ? new Date(created * 1000).toISOString() : new Date().toISOString(),
  };
}

export function creditPackSessionParams(input: {
  profileId: string;
  ownerUserId: string;
  email: string | null;
  customerId: string | null;
  origin: string;
  priceId: string;
}): Stripe.Checkout.SessionCreateParams {
  const metadata = {
    profile_id: input.profileId,
    owner_user_id: input.ownerUserId,
    credit_pack: CREDIT_PACK_METADATA,
  };
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    client_reference_id: input.profileId,
    line_items: [{ price: input.priceId, quantity: 1 }],
    success_url: `${input.origin}/lo/dashboard?credits=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/lo/dashboard?credits=cancel`,
    metadata,
    payment_intent_data: { metadata },
  };
  if (input.customerId) params.customer = input.customerId;
  else if (input.email) params.customer_email = input.email;
  return params;
}

export interface InvoicePayment {
  invoiceId: string;
  subscriptionId: string | null;
  customerId: string | null;
  amountCents: number;
  currency: string;
  paidAt: string;
}

interface InvoiceShape {
  id?: string;
  amount_paid?: number;
  currency?: string;
  customer?: string | { id?: string } | null;
  subscription?: string | { id?: string } | null;
  parent?: { subscription_details?: { subscription?: string | { id?: string } | null } | null } | null;
  status_transitions?: { paid_at?: number | null } | null;
  created?: number;
}

function idOf(value: string | { id?: string } | null | undefined): string | null {
  const raw = typeof value === 'string' ? value : value && typeof value === 'object' ? value.id : undefined;
  return typeof raw === 'string' && STRIPE_ID.test(raw) ? raw : null;
}

/** A paid subscription invoice, for the admin payments list. */
export function invoicePaymentFromEvent(invoice: unknown): InvoicePayment | null {
  if (!invoice || typeof invoice !== 'object') return null;
  const record = invoice as InvoiceShape;
  const invoiceId = idOf(record.id);
  const amount = record.amount_paid;
  if (!invoiceId || typeof amount !== 'number' || !Number.isInteger(amount) || amount < 0) return null;
  const paidUnix = record.status_transitions?.paid_at ?? record.created ?? null;
  return {
    invoiceId,
    subscriptionId: idOf(record.subscription) ?? idOf(record.parent?.subscription_details?.subscription),
    customerId: idOf(record.customer),
    amountCents: amount,
    currency: typeof record.currency === 'string' && record.currency ? record.currency : 'usd',
    paidAt: typeof paidUnix === 'number' ? new Date(paidUnix * 1000).toISOString() : new Date().toISOString(),
  };
}
