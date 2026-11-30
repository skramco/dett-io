import Stripe from 'stripe';
import { grantOpeningCredit, replaceCalculatorPicks } from '@/lib/stripe/ledger';
import { handleStripeWebhook } from '@/lib/stripe/webhook';
import { getStripe } from '@/lib/stripe/client';
import { readStripeWebhookSecret } from '@/lib/stripe/env';
import { createBillingRepository } from '@/lib/stripe/repository';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const stripe = getStripe();
  const service = createServiceRoleClient();
  // Signature checks do not call Stripe. This placeholder is not a credential.
  const verifier = stripe ?? new Stripe('sk_test_webhook_verify_only');
  return handleStripeWebhook(request, {
    webhookSecret: readStripeWebhookSecret(),
    ready: Boolean(stripe && service),
    constructEvent: (payload, signature, secret) => verifier.webhooks.constructEvent(payload, signature, secret),
    retrieveSubscription: async (id) => {
      if (!stripe) throw new Error('unconfigured');
      return stripe.subscriptions.retrieve(id);
    },
    grantOpeningCredit: service
      ? async ({ profileId, sessionId }) => {
          await grantOpeningCredit(service, profileId, sessionId);
        }
      : undefined,
    replacePicks: service
      ? async (profileId, picks) => {
          await replaceCalculatorPicks(service, profileId, picks);
        }
      : undefined,
    repo: service
      ? createBillingRepository(service)
      : {
          async profileOwner() {
            return undefined;
          },
          async getByProfileId() {
            return null;
          },
          async findBySubscriptionId() {
            return null;
          },
          async findByCustomerId() {
            return null;
          },
          async save() {
            throw new Error('billing save failed');
          },
        },
  });
}
