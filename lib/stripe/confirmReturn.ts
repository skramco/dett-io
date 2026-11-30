import { applySubscriptionSnapshot, linkFromCheckoutSession, snapshotFromSubscription } from '@/lib/stripe/billing';
import { getStripe } from '@/lib/stripe/client';
import { grantOpeningCredit, replaceEntitledPicks } from '@/lib/stripe/ledger';
import { calculatorsFromMetadata, planFromMetadata } from '@/lib/stripe/plan';
import { createBillingRepository } from '@/lib/stripe/repository';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

const CHECKOUT_SESSION_ID = /^cs_[A-Za-z0-9_]+$/;

/**
 * Records the subscription when the owner returns from Checkout, so Publish
 * does not wait on the webhook. Failures stay quiet. The webhook is the
 * ongoing source of truth. Card data is never read here.
 */
export async function confirmLoCheckoutReturn(userId: string, sessionId: string): Promise<void> {
  try {
    if (!CHECKOUT_SESSION_ID.test(sessionId)) return;
    const stripe = getStripe();
    const service = createServiceRoleClient();
    if (!stripe || !service) return;
    const repo = createBillingRepository(service);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const link = linkFromCheckoutSession(session);
    if (!link?.subscriptionId) return;
    const owner = await repo.profileOwner(link.profileId);
    if (owner !== userId) return;
    const subscription = snapshotFromSubscription(await stripe.subscriptions.retrieve(link.subscriptionId));
    if (!subscription) return;
    const sessionPlan = planFromMetadata(link.metadata);
    await applySubscriptionSnapshot(
      repo,
      {
        ...subscription,
        ownerUserId: userId,
        customerId: subscription.customerId ?? link.customerId,
        plan: sessionPlan ?? subscription.plan,
      },
      subscription.created,
      link.profileId,
    );
    const plan = sessionPlan ?? subscription.plan;
    if (plan && Object.prototype.hasOwnProperty.call(link.metadata, 'calculators')) {
      await replaceEntitledPicks(service, link.profileId, calculatorsFromMetadata(link.metadata), plan);
    }
    if (link.paymentStatus === 'paid' && link.metadata.credit_pack === 'opening' && link.sessionId) {
      await grantOpeningCredit(service, link.profileId, link.sessionId);
    }
  } catch {
    // Leave the editor usable. A signed webhook can still record the status.
  }
}
