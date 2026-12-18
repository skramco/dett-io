import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoTopBar } from '@/components/lo/editor/LoTopBar';
import { RealtorDashboard } from '@/components/realtor/RealtorDashboard';
import { inter } from '@/lib/fonts/inter';
import { getRealtorSessionEmail } from '@/lib/realtor/authServer';
import { loadRealtorInsights } from '@/lib/realtor/loadInsights';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your listing insights',
  robots: { index: false, follow: false },
};

export default async function RealtorListingsPage() {
  const email = await getRealtorSessionEmail();
  if (!email) redirect('/realtors');
  const insights = await loadRealtorInsights(email);
  return (
    <div className={inter.className} style={{ background: '#F6F7F9', color: '#0B0D12', minHeight: '100vh' }}>
      <LoTopBar pageLabel="Listing insights" />
      <RealtorDashboard email={email} insights={insights} />
    </div>
  );
}
