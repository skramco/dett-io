import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoSetup } from '@/components/lo/LoSetup';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Claim your loan officer page',
  robots: { index: false, follow: false },
};

export default async function LoClaimPage() {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');

  const { data, error } = await session.supabase
    .from('lo_profiles')
    .select('id')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) redirect('/lo/dashboard');

  return (
    <LoFlowFrame>
      <LoSetup />
    </LoFlowFrame>
  );
}
