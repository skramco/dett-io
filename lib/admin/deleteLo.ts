/**
 * Admin "Delete LO". The delete is soft (lib/supabase/lo-delete.sql). Before it
 * runs, a Stripe subscription that could still bill is canceled right away,
 * with no proration or refund, so a deleted LO is never charged again.
 */

/** Stripe statuses that can still produce a charge. */
const BILLABLE = new Set(['active', 'trialing', 'past_due', 'unpaid', 'incomplete', 'paused']);

export function subscriptionNeedsCancel(billing: { stripe_subscription_id: string | null; status: string | null } | null): boolean {
  return Boolean(billing?.stripe_subscription_id) && BILLABLE.has(billing?.status ?? '');
}

/** True when Stripe says the subscription is already gone or canceled, so the delete can go ahead. */
export function stripeCancelAlreadyDone(failure: unknown): boolean {
  if (!failure || typeof failure !== 'object') return false;
  const error = failure as { code?: unknown; statusCode?: unknown; message?: unknown };
  if (error.code === 'resource_missing') return true;
  return typeof error.message === 'string' && /already (been )?canceled|canceled subscription/i.test(error.message);
}

/** Profiles the admin page should list: everything not soft-deleted. */
export function withoutDeleted<T extends { deleted_at?: string | null }>(rows: readonly T[]): T[] {
  return rows.filter((row) => !row.deleted_at);
}
