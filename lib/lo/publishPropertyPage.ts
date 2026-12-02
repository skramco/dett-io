import { creditNeedsFollowUpTopUp, creditPublishDecision } from '@/lib/lo/credits';
import { PAGE_COST_CENTS, TOP_UP_AMOUNT_CENTS } from '@/lib/lo/editorPlan';

const IN_PROGRESS = 'A credit purchase is already in progress. Try again shortly.';
const TOP_UP_FAILED =
  'The card on file could not be charged. This flyer was not published. Flyers already live stay up until they expire.';
const NEED_CREDITS =
  'Add credits to publish a property flyer. Flyers already live stay up until they expire.';

export interface PublishPropertyPageDeps {
  claimTopUp: () => Promise<boolean>;
  releaseTopUp: () => Promise<void>;
  chargeTopUp: (idempotencyKey: string) => Promise<{ paymentIntentId: string } | null>;
  grantTopUp: (paymentIntentId: string) => Promise<void>;
  markTopUpFailed: () => Promise<void>;
  clearTopUpFailed: () => Promise<void>;
  debit: () => Promise<string>;
  insertExempt: () => Promise<string>;
  sendReceipt: () => Promise<void>;
}

/**
 * Publishes one property page.
 * Billing-exempt officers skip the ledger.
 * A failed top-up does not publish. An existing page is left untouched.
 */
export async function publishPropertyPage(input: {
  exempt: boolean;
  balanceCents: number;
  autoTopUp: boolean;
  attemptKey: string;
}, deps: PublishPropertyPageDeps): Promise<{ ok: true; pageId: string } | { ok: false; error: string }> {
  if (input.exempt) {
    return { ok: true, pageId: await deps.insertExempt() };
  }

  let balance = input.balanceCents;
  const decision = creditPublishDecision({ balanceCents: balance, autoTopUp: input.autoTopUp });
  if (decision === 'insufficient') return { ok: false, error: NEED_CREDITS };
  if (decision === 'top_up') {
    const topped = await runTopUp(input.attemptKey, deps);
    if (!topped.ok) return topped;
    balance += TOP_UP_AMOUNT_CENTS;
  }
  if (balance < PAGE_COST_CENTS) return { ok: false, error: NEED_CREDITS };

  let pageId: string;
  try {
    pageId = await deps.debit();
  } catch {
    return { ok: false, error: NEED_CREDITS };
  }

  const after = balance - PAGE_COST_CENTS;
  if (creditNeedsFollowUpTopUp(after, input.autoTopUp) && decision !== 'top_up') {
    await runTopUp(`${input.attemptKey}-follow`, deps);
  }
  return { ok: true, pageId };
}

async function runTopUp(
  idempotencyKey: string,
  deps: PublishPropertyPageDeps,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const claimed = await deps.claimTopUp();
  if (!claimed) return { ok: false, error: IN_PROGRESS };
  try {
    const charge = await deps.chargeTopUp(idempotencyKey);
    if (!charge) {
      await deps.markTopUpFailed();
      return { ok: false, error: TOP_UP_FAILED };
    }
    await deps.grantTopUp(charge.paymentIntentId);
    await deps.clearTopUpFailed();
    try {
      await deps.sendReceipt();
    } catch {
      // The charge and the ledger row stand. A missing receipt does not unpublish.
    }
    return { ok: true };
  } finally {
    await deps.releaseTopUp();
  }
}
