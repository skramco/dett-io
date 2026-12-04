/**
 * Stripe billing is configured only through Netlify environment variables.
 * Never commit values for these names:
 * STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
 * NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, and the STRIPE_PRICE_* ids.
 *
 * Hosted Checkout uses the secret key and the Price ids. Payment details
 * are entered on Stripe Checkout. The publishable key is not used to collect
 * payment details. Set it in Netlify with the others.
 *
 * Price ids, not amounts: base monthly, base annual, extra calculator
 * (licensed per unit), all-extras bundle, and remove branding. Create those
 * Prices in the Stripe Dashboard. Property flyers (two dollars after the first two
 * free per NMLS ID) spend credit from a one-time credit pack Price,
 * STRIPE_PRICE_CREDIT_PACK.
 *
 * Webhook endpoint: https://dett.io/api/stripe/webhook
 * Events: checkout.session.completed, customer.subscription.created,
 * customer.subscription.updated, customer.subscription.deleted, invoice.paid.
 */
export const STRIPE_ENV_NAMES = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
  'STRIPE_PRICE_BASE_MONTHLY',
  'STRIPE_PRICE_BASE_ANNUAL',
  'STRIPE_PRICE_EXTRA_CALCULATOR',
  'STRIPE_PRICE_ALL_EXTRAS',
  'STRIPE_PRICE_REMOVE_BRANDING',
  'STRIPE_PRICE_CREDIT_PACK',
] as const;

export interface StripePriceCatalog {
  baseMonthly: string;
  baseAnnual: string;
  extraCalculator: string;
  allExtras: string;
  removeBranding: string;
}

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

function readPrice(name: (typeof STRIPE_ENV_NAMES)[number]): string | null {
  const priceId = nonempty(process.env[name]);
  if (!priceId || !PRICE_ID.test(priceId)) return null;
  return priceId;
}

/** Stripe Price ids from the dashboard. Amounts for Checkout stay in Stripe. */
export function readStripePriceCatalog(): StripePriceCatalog | null {
  const baseMonthly = readPrice('STRIPE_PRICE_BASE_MONTHLY');
  const baseAnnual = readPrice('STRIPE_PRICE_BASE_ANNUAL');
  const extraCalculator = readPrice('STRIPE_PRICE_EXTRA_CALCULATOR');
  const allExtras = readPrice('STRIPE_PRICE_ALL_EXTRAS');
  const removeBranding = readPrice('STRIPE_PRICE_REMOVE_BRANDING');
  if (!baseMonthly || !baseAnnual || !extraCalculator || !allExtras || !removeBranding) return null;
  return { baseMonthly, baseAnnual, extraCalculator, allExtras, removeBranding };
}

/** One-time Price for the flyer credit pack (20 dollars). Separate so subscriptions work without it. */
export function readCreditPackPrice(): string | null {
  return readPrice('STRIPE_PRICE_CREDIT_PACK');
}

export function stripeCheckoutConfigured(): boolean {
  return Boolean(readStripeSecretKey() && readStripePriceCatalog());
}
