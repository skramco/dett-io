import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoEditor } from '@/components/lo/LoEditor';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { toLoDraftProfile } from '@/lib/lo/auth/slugClaim';
import type { BillingPeriod, CalculatorAddon } from '@/lib/lo/editorPlan';
import type { LoCalculatorPick } from '@/lib/lo/profile';
import { confirmLoCheckoutReturn } from '@/lib/stripe/confirmReturn';
import { stripeCheckoutConfigured } from '@/lib/stripe/env';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Edit your loan officer page',
  robots: { index: false, follow: false },
};

export default async function LoEditPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; session_id?: string }>;
}) {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');
  const params = await searchParams;
  const checkoutNotice = params.checkout === 'success' ? 'success' : params.checkout === 'cancel' ? 'cancel' : null;
  if (checkoutNotice === 'success' && params.session_id) {
    await confirmLoCheckoutReturn(session.user.id, params.session_id);
  }

  const { data, error } = await session.supabase
    .from('lo_profiles')
    .select('*')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) redirect('/lo/claim');

  const picksResult = await session.supabase
    .from('lo_profile_calculators')
    .select('calculator_slug, sort_order')
    .eq('profile_id', data.id)
    .order('sort_order', { ascending: true });
  if (picksResult.error) throw new Error(picksResult.error.message);

  const picks: LoCalculatorPick[] = (picksResult.data ?? []).map((row) => ({
    calculator_slug: row.calculator_slug,
    sort_order: row.sort_order,
  }));

  const billing = await session.supabase
    .from('lo_billing')
    .select('billing_period, calculator_addon, auto_top_up')
    .eq('profile_id', data.id)
    .maybeSingle();
  const ledger = await session.supabase.from('lo_credit_ledger').select('amount_cents').eq('profile_id', data.id);
  const creditCents = ledger.error ? 0 : (ledger.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const period: BillingPeriod = billing.data?.billing_period === 'annual' ? 'annual' : 'monthly';
  const addon: CalculatorAddon =
    billing.data?.calculator_addon === 'each' || billing.data?.calculator_addon === 'all'
      ? billing.data.calculator_addon
      : 'none';
  const initialPlan = billing.error || !billing.data
    ? null
    : { billing: period, addon, autoTopUp: billing.data.auto_top_up !== false };

  return (
    <LoFlowFrame>
      <LoEditor
        initialProfile={toLoDraftProfile(data)}
        initialPicks={picks}
        checkoutAvailable={stripeCheckoutConfigured()}
        checkoutNotice={checkoutNotice}
        initialPlan={initialPlan}
        creditCents={creditCents}
      />
    </LoFlowFrame>
  );
}
