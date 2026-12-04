import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { isAdminEmail } from '@/lib/admin/admin';
import { loadAdminOverview } from '@/lib/admin/loadOverview';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

/** Dett.io admin. Sign in at /lo/start with an email listed in DETT_ADMIN_EMAILS. */
export default async function AdminPage() {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');
  if (!isAdminEmail(session.user.email)) notFound();
  const service = createServiceRoleClient();
  if (!service) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set.');
  const overview = await loadAdminOverview(service, new Date());
  return <AdminDashboard overview={overview} />;
}
