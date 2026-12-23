import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoDashboard } from '@/components/lo/dashboard/LoDashboard';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { loadLoDashboard } from '@/lib/lo/dashboard';
import { confirmCreditPackReturn } from '@/lib/stripe/creditPackReturn';
import { readCreditPackPrice } from '@/lib/stripe/env';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your dashboard',
  robots: { index: false, follow: false },
};

export default async function LoDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ credits?: string; session_id?: string }>;
}) {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');
  const params = await searchParams;

  const { data, error } = await session.supabase
    .from('lo_profiles')
    .select('*')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) redirect('/lo/claim');

  let creditNotice: 'added' | 'pending' | 'canceled' | null = null;
  if (params.credits === 'success' && params.session_id) {
    creditNotice = (await confirmCreditPackReturn(session.user.id, data.id, params.session_id)) ? 'added' : 'pending';
  } else if (params.credits === 'cancel') {
    creditNotice = 'canceled';
  }

  const dashboard = await loadLoDashboard(data, {
    user: session.supabase,
    service: createServiceRoleClient(),
    now: new Date(),
  });

  return (
    <LoFlowFrame nav="dashboard">
      <LoDashboard data={dashboard} creditPackAvailable={Boolean(readCreditPackPrice())} creditNotice={creditNotice} />
    </LoFlowFrame>
  );
}
