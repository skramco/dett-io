import Stripe from 'stripe';
import { readStripeSecretKey } from '@/lib/stripe/env';

let stripe: Stripe | null = null;
let stripeKey: string | null = null;

/** Server-only Stripe client. Returns null when STRIPE_SECRET_KEY is unset. */
export function getStripe(): Stripe | null {
  const key = readStripeSecretKey();
  if (!key) return null;
  if (!stripe || stripeKey !== key) {
    stripe = new Stripe(key);
    stripeKey = key;
  }
  return stripe;
}
