import type { LoPageStatus } from '@/lib/lo/dashboard';
import { loPageStatus } from '@/lib/lo/dashboard';
import { loNmlsVerified } from '@/lib/lo/profile';
import { loPlanTier, type LoPlanTier } from '@/lib/lo/tier';
import type { Database } from '@/lib/supabase/types';

/**
 * ENG-676 Dett.io admin. Access is by email: DETT_ADMIN_EMAILS holds a
 * comma separated list. The signed-in account email must be on it. With
 * the variable unset, nobody is an admin.
 */
export function adminEmails(raw: string | undefined = process.env.DETT_ADMIN_EMAILS): string[] {
  return (raw ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.includes('@'));
}

export function isAdminEmail(email: string | null | undefined, raw?: string): boolean {
  const normalized = (email ?? '').trim().toLowerCase();
  if (!normalized) return false;
  return adminEmails(raw).includes(normalized);
}

export type NmlsReviewAction = 'approve' | 'reject' | 'revoke';

export function parseNmlsReviewAction(value: unknown): NmlsReviewAction | null {
  return value === 'approve' || value === 'reject' || value === 'revoke' ? value : null;
}

type ProfileUpdate = Database['public']['Tables']['lo_profiles']['Update'];

/**
 * The profile write for one admin decision. Approve pins the NMLS ID on the
 * profile now, so a later change to the ID needs a new approval. Reject and
 * revoke take the page private.
 */
export function planNmlsReview(input: {
  action: NmlsReviewAction;
  individualNmlsId: string | null;
  at: string;
}): { ok: true; patch: ProfileUpdate; nmlsId: string | null } | { ok: false; error: string } {
  const nmlsId = (input.individualNmlsId ?? '').trim();
  if (input.action === 'approve') {
    if (!/^\d{1,12}$/.test(nmlsId)) return { ok: false, error: 'This profile has no NMLS ID to approve.' };
    return {
      ok: true,
      nmlsId,
      patch: { nmls_verified_id: nmlsId, nmls_verified_at: input.at, nmls_check_result: 'verified', nmls_checked_at: input.at },
    };
  }
  return {
    ok: true,
    nmlsId: /^\d{1,12}$/.test(nmlsId) ? nmlsId : null,
    patch: {
      nmls_verified_id: null,
      nmls_verified_at: null,
      nmls_manually_verified: false,
      nmls_check_result: input.action === 'reject' ? 'rejected' : null,
      nmls_checked_at: input.at,
      published: false,
    },
  };
}

type ProfileRow = Database['public']['Tables']['lo_profiles']['Row'];
type BillingRow = Pick<
  Database['public']['Tables']['lo_billing']['Row'],
  'profile_id' | 'status' | 'billing_period' | 'current_period_end' | 'cancel_at_period_end' | 'calculator_addon' | 'remove_branding'
>;

export interface AdminProfileRow {
  id: string;
  slug: string;
  name: string | null;
  createdAt: string;
  profileEmail: string | null;
  accountEmail: string | null;
  nmlsId: string | null;
  company: string | null;
  states: string[];
  temporaryAuthorityStates: string[];
  status: LoPageStatus;
  checkResult: string | null;
  approved: boolean;
  published: boolean;
  tier: LoPlanTier;
  subscriptionStatus: string | null;
  billingPeriod: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  freeCalculator: string | null;
  calculators: number;
  paidCents: number;
  creditCents: number;
  flyers: number;
  freeFlyersUsed: number;
  views30: number;
  leads30: number;
}

export interface AdminOverview {
  rows: AdminProfileRow[];
  totals: {
    pages: number;
    live: number;
    pendingAuthorization: number;
    paid: number;
    free: number;
    lapsed: number;
    paidCents: number;
    creditCents: number;
    flyers: number;
    views30: number;
    leads30: number;
    signups30: number;
  };
}

function sumBy<T>(rows: readonly T[], key: (row: T) => string | null, value: (row: T) => number): Map<string, number> {
  const out = new Map<string, number>();
  for (const row of rows) {
    const id = key(row);
    if (!id) continue;
    out.set(id, (out.get(id) ?? 0) + value(row));
  }
  return out;
}

/** Joins every table the admin page shows into one row per profile. Pure, so it is easy to test. */
export function buildAdminOverview(input: {
  profiles: readonly ProfileRow[];
  billing: readonly BillingRow[];
  payments: readonly { profile_id: string | null; amount_cents: number }[];
  ledger: readonly { profile_id: string; amount_cents: number }[];
  picks: readonly { profile_id: string }[];
  flyers: readonly { profile_id: string }[];
  freeUsage: readonly { nmls_id: string }[];
  events: readonly { profile_id: string; kind: string }[];
  accountEmails: ReadonlyMap<string, string>;
  now: Date;
}): AdminOverview {
  const billing = new Map(input.billing.map((row) => [row.profile_id, row]));
  const paid = sumBy(input.payments, (row) => row.profile_id, (row) => row.amount_cents);
  const credit = sumBy(input.ledger, (row) => row.profile_id, (row) => row.amount_cents);
  const picks = sumBy(input.picks, (row) => row.profile_id, () => 1);
  const flyers = sumBy(input.flyers, (row) => row.profile_id, () => 1);
  const freeUsed = sumBy(input.freeUsage, (row) => row.nmls_id, () => 1);
  const views = sumBy(input.events, (row) => (row.kind === 'page_view' || row.kind === 'flyer_view' ? row.profile_id : null), () => 1);
  const leads = sumBy(input.events, (row) => (row.kind === 'lead' ? row.profile_id : null), () => 1);
  const since = input.now.getTime() - 30 * 24 * 60 * 60 * 1000;

  const rows: AdminProfileRow[] = input.profiles.map((profile) => {
    const bill = billing.get(profile.id);
    const tier = loPlanTier(profile);
    const approved = loNmlsVerified(profile);
    // The admin list does not load each page's checklist, so "ready" follows the published flag.
    const status = loPageStatus({ profile, ready: profile.published });
    return {
      id: profile.id,
      slug: profile.slug,
      name: profile.full_name,
      createdAt: profile.created_at,
      profileEmail: profile.email,
      accountEmail: profile.owner_user_id ? (input.accountEmails.get(profile.owner_user_id) ?? null) : null,
      nmlsId: profile.individual_nmls_id,
      company: profile.company_dba || profile.company_legal_name,
      states: profile.licensed_states ?? [],
      temporaryAuthorityStates: profile.temporary_authority_states ?? [],
      status,
      checkResult: profile.nmls_check_result,
      approved,
      published: profile.published,
      tier,
      subscriptionStatus: profile.subscription_status,
      billingPeriod: bill?.billing_period ?? null,
      periodEnd: bill?.current_period_end ?? null,
      cancelAtPeriodEnd: bill?.cancel_at_period_end === true,
      freeCalculator: profile.free_calculator_slug,
      calculators: picks.get(profile.id) ?? 0,
      paidCents: paid.get(profile.id) ?? 0,
      creditCents: Math.max(0, credit.get(profile.id) ?? 0),
      flyers: flyers.get(profile.id) ?? 0,
      freeFlyersUsed: profile.nmls_verified_id ? (freeUsed.get(profile.nmls_verified_id) ?? 0) : 0,
      views30: views.get(profile.id) ?? 0,
      leads30: leads.get(profile.id) ?? 0,
    };
  });

  // Pages waiting on Mark first, then newest.
  rows.sort((a, b) => {
    const waitA = a.status === 'pending_authorization' ? 0 : 1;
    const waitB = b.status === 'pending_authorization' ? 0 : 1;
    return waitA - waitB || b.createdAt.localeCompare(a.createdAt);
  });

  const totals = {
    pages: rows.length,
    live: rows.filter((row) => row.status === 'live').length,
    pendingAuthorization: rows.filter((row) => row.status === 'pending_authorization').length,
    paid: rows.filter((row) => row.tier === 'paid').length,
    free: rows.filter((row) => row.tier === 'free').length,
    lapsed: rows.filter((row) => row.tier === 'lapsed').length,
    paidCents: rows.reduce((sum, row) => sum + row.paidCents, 0),
    creditCents: rows.reduce((sum, row) => sum + row.creditCents, 0),
    flyers: rows.reduce((sum, row) => sum + row.flyers, 0),
    views30: rows.reduce((sum, row) => sum + row.views30, 0),
    leads30: rows.reduce((sum, row) => sum + row.leads30, 0),
    signups30: rows.filter((row) => new Date(row.createdAt).getTime() >= since).length,
  };
  return { rows, totals };
}
