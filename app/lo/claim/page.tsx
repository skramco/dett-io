import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoSetup } from '@/components/lo/LoSetup';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { isAdminEmail } from '@/lib/admin/access';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Claim your loan officer page',
  robots: { index: false, follow: false },
};

export default async function LoClaimPage() {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');
  // Every sign-in lands here. An admin goes to /admin, unless they are
  // already editing as an LO from /admin.
  if (!session.user.actingAdmin && isAdminEmail(session.user.email)) redirect('/admin');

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
