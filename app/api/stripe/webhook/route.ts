import Stripe from 'stripe';
import { grantCreditPack, recordPayment, replaceCalculatorPicks } from '@/lib/stripe/ledger';
import { handleStripeWebhook } from '@/lib/stripe/webhook';
import { getStripe } from '@/lib/stripe/client';
import { readStripeWebhookSecret } from '@/lib/stripe/env';
import { sendSubscriptionConfirmation } from '@/lib/stripe/receipt';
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
    replacePicks: service
      ? async (profileId, picks) => {
          await replaceCalculatorPicks(service, profileId, picks);
        }
      : undefined,
    grantCreditPack: service
      ? async (grant) => {
          await grantCreditPack(service, { profileId: grant.profileId, sessionId: grant.sessionId, amountCents: grant.amountCents });
          await recordPayment(service, {
            profileId: grant.profileId,
            stripeRef: grant.sessionId,
            kind: 'credit_pack',
            amountCents: grant.amountCents,
            currency: grant.currency,
            paidAt: grant.paidAt,
          });
        }
      : undefined,
    recordInvoice: service
      ? async (payment, profileId) => {
          await recordPayment(service, {
            profileId,
            stripeRef: payment.invoiceId,
            kind: 'subscription',
            amountCents: payment.amountCents,
            currency: payment.currency,
            paidAt: payment.paidAt,
          });
        }
      : undefined,
    sendRenewalConfirmation: async (to, terms) => {
      await sendSubscriptionConfirmation({ to, terms, apiKey: process.env.RESEND_API_KEY ?? null });
    },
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
