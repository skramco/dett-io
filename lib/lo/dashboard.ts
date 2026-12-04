import type { SupabaseClient } from '@supabase/supabase-js';
import {
  countLoButtonClicks,
  LO_BUTTON_CLICK_KINDS,
  summarizeLoEvents,
  type LoAnalyticsSummary,
  type LoButtonClicks,
} from '@/lib/lo/analytics';
import { freeFlyersLeft } from '@/lib/lo/flyerPricing';
import { isLoProfileReadyToPublish, loNmlsVerified, type LoCalculatorPick } from '@/lib/lo/profile';
import { draftToPublishFields } from '@/lib/lo/auth/claim';
import { toLoDraftProfile, type LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { freeCalculatorSlug, loHasFeature, loPlanTier, type LoPlanTier } from '@/lib/lo/tier';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;
type ProfileRow = Database['public']['Tables']['lo_profiles']['Row'];

/** What the LO sees first: is the page live, and if not, what is it waiting on. */
export type LoPageStatus = 'live' | 'pending_authorization' | 'not_approved' | 'plan_ended' | 'draft';

export function loPageStatus(input: {
  profile: Pick<
    LoDraftProfile,
    'published' | 'billing_exempt' | 'subscription_status' | 'free_plan_chosen' | 'nmls_manually_verified' | 'nmls_verified_id' | 'individual_nmls_id' | 'nmls_check_result'
  >;
  ready: boolean;
}): LoPageStatus {
  const { profile } = input;
  if (loPlanTier(profile) === 'lapsed') return 'plan_ended';
  if (!profile.billing_exempt && !loNmlsVerified(profile)) {
    return profile.nmls_check_result && profile.nmls_check_result !== 'verified' ? 'not_approved' : 'pending_authorization';
  }
  if (profile.published && input.ready) return 'live';
  return 'draft';
}

export interface LoDashboardData {
  profile: LoDraftProfile;
  tier: LoPlanTier;
  status: LoPageStatus;
  ready: boolean;
  picks: string[];
  freeCalculator: string | null;
  billing: {
    period: 'monthly' | 'annual' | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
  creditCents: number;
  freeFlyersLeft: number | null;
  activeFlyers: number;
  totalFlyers: number;
  /** Full analytics. Null on the free plan: the full view is a paid feature. */
  analytics: LoAnalyticsSummary | null;
  /** Page visits in the last 30 days, the basic view every plan gets. Null if it could not be read. */
  pageViews30: number | null;
  /** Apply, Call, and Email taps in the last 30 days, the basic view every plan gets. Null if it could not be read. */
  buttonClicks30: LoButtonClicks | null;
}

/**
 * Everything the LO dashboard shows. The service role reads the free flyer
 * count (it spans accounts by NMLS ID) and the analytics events. Every
 * other read is scoped to this profile.
 */
export async function loadLoDashboard(
  row: ProfileRow,
  deps: { user: Client; service: Client | null; now: Date },
): Promise<LoDashboardData> {
  const profile = toLoDraftProfile(row);
  const tier = loPlanTier(profile);
  const since = new Date(deps.now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const fullAnalytics = loHasFeature(tier, 'analytics');
  const [picksResult, billingResult, ledgerResult, flyersResult, usageResult, eventsResult, viewsResult, clicksResult] = await Promise.all([
    deps.user
      .from('lo_profile_calculators')
      .select('calculator_slug, sort_order')
      .eq('profile_id', profile.id)
      .order('sort_order', { ascending: true }),
    deps.user
      .from('lo_billing')
      .select('billing_period, current_period_end, cancel_at_period_end')
      .eq('profile_id', profile.id)
      .maybeSingle(),
    deps.user.from('lo_credit_ledger').select('amount_cents').eq('profile_id', profile.id),
    deps.user.from('lo_property_pages').select('id, expires_at').eq('profile_id', profile.id).limit(500),
    deps.service && profile.nmls_verified_id
      ? deps.service
          .from('lo_flyer_usage')
          .select('id', { count: 'exact', head: true })
          .eq('nmls_id', profile.nmls_verified_id)
          .eq('charge', 'free')
      : Promise.resolve(null),
    deps.service && fullAnalytics
      ? deps.service
          .from('lo_page_events')
          .select('kind, calculator_slug, property_page_id, source, created_at')
          .eq('profile_id', profile.id)
          .gte('created_at', since)
          .order('created_at', { ascending: false })
          .limit(20000)
      : Promise.resolve(null),
    // Free plan: only the visit count, never the rows.
    deps.service && !fullAnalytics
      ? deps.service
          .from('lo_page_events')
          .select('id', { count: 'exact', head: true })
          .eq('profile_id', profile.id)
          .eq('kind', 'page_view')
          .gte('created_at', since)
      : Promise.resolve(null),
    // Free plan: button taps, read as the kind column only.
    deps.service && !fullAnalytics
      ? deps.service
          .from('lo_page_events')
          .select('kind')
          .eq('profile_id', profile.id)
          .in('kind', [...LO_BUTTON_CLICK_KINDS])
          .gte('created_at', since)
          .limit(20000)
      : Promise.resolve(null),
  ]);

  const picks: LoCalculatorPick[] = (picksResult.data ?? []).map((pick) => ({
    calculator_slug: pick.calculator_slug,
    sort_order: pick.sort_order,
  }));
  const ready = isLoProfileReadyToPublish(draftToPublishFields(profile), picks);
  const nowIso = deps.now.toISOString();
  const flyers = flyersResult.data ?? [];
  const analytics = eventsResult && !eventsResult.error ? summarizeLoEvents(eventsResult.data ?? [], deps.now) : null;

  return {
    profile,
    tier,
    status: loPageStatus({ profile, ready }),
    ready,
    picks: picks.map((pick) => pick.calculator_slug),
    freeCalculator: freeCalculatorSlug(profile.free_calculator_slug),
    billing: billingResult.data
      ? {
          period: billingResult.data.billing_period ?? null,
          currentPeriodEnd: billingResult.data.current_period_end,
          cancelAtPeriodEnd: billingResult.data.cancel_at_period_end === true,
        }
      : null,
    creditCents: Math.max(0, (ledgerResult.data ?? []).reduce((sum, entry) => sum + entry.amount_cents, 0)),
    freeFlyersLeft: usageResult && !usageResult.error ? freeFlyersLeft(usageResult.count ?? 0) : null,
    activeFlyers: flyers.filter((flyer) => flyer.expires_at > nowIso).length,
    totalFlyers: flyers.length,
    analytics,
    pageViews30: analytics ? analytics.pageViews : viewsResult && !viewsResult.error ? (viewsResult.count ?? 0) : null,
    buttonClicks30: analytics
      ? analytics.buttonClicks
      : clicksResult && !clicksResult.error
        ? countLoButtonClicks(clicksResult.data ?? [])
        : null,
  };
}
