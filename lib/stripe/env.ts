/**
 * Stripe billing is configured only through Netlify environment variables.
 * Never commit values for these names:
 * STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
 * NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, STRIPE_PRICE_ID.
 *
 * Hosted Checkout uses the secret key and STRIPE_PRICE_ID. Payment details
 * are entered on Stripe Checkout. The publishable key is not used to collect
 * payment details. Set it in Netlify with the others.
 *
 * Webhook endpoint: https://dett.io/api/stripe/webhook
 * Events: checkout.session.completed, customer.subscription.created,
 * customer.subscription.updated, customer.subscription.deleted.
 */
export const STRIPE_ENV_NAMES = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
  'STRIPE_PRICE_ID',
] as const;

export const STRIPE_WEBHOOK_PATH = '/api/stripe/webhook';

const PRICE_ID = /^price_[A-Za-z0-9]+$/;

function nonempty(value: string | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function readStripeSecretKey(): string | null {
  return nonempty(process.env.STRIPE_SECRET_KEY);
}

export function readStripeWebhookSecret(): string | null {
  return nonempty(process.env.STRIPE_WEBHOOK_SECRET);
}

/** Stripe Price id from the dashboard. Amounts stay in Stripe, not in code. */
export function readStripePriceId(): string | null {
  const priceId = nonempty(process.env.STRIPE_PRICE_ID);
  if (!priceId || !PRICE_ID.test(priceId)) return null;
  return priceId;
}

export function stripeCheckoutConfigured(): boolean {
  return Boolean(readStripeSecretKey() && readStripePriceId());
}
