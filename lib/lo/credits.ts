import { PAGE_COST_CENTS, TOP_UP_THRESHOLD_CENTS } from '@/lib/lo/editorPlan';

export type CreditReason = 'opening_pack' | 'top_up' | 'property_page';

/**
 * Auto top-up runs when the balance is below $15.
 * A failed top-up blocks a new property page.
 * With top-up off, a page publishes only when the balance covers $0.25.
 */
export function creditPublishDecision(input: {
  balanceCents: number;
  autoTopUp: boolean;
}): 'top_up' | 'debit' | 'insufficient' {
  if (input.autoTopUp && input.balanceCents < TOP_UP_THRESHOLD_CENTS) return 'top_up';
  if (input.balanceCents < PAGE_COST_CENTS) return 'insufficient';
  return 'debit';
}

/** After a $0.25 debit, top up when the new balance is below $15. */
export function creditNeedsFollowUpTopUp(balanceAfterDebitCents: number, autoTopUp: boolean): boolean {
  return autoTopUp && balanceAfterDebitCents < TOP_UP_THRESHOLD_CENTS;
}
