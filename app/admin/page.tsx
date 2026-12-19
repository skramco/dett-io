import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { LoAccountNav } from '@/components/lo/nav/LoAccountNav';
import { isAdminEmail } from '@/lib/admin/admin';
import { loadAdminFlyers } from '@/lib/admin/loadFlyers';
import { loadAdminOverview } from '@/lib/admin/loadOverview';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

/** Dett.io admin. Sign in at /lo/start with an email listed in DETT_ADMIN_EMAILS. */
export default async function AdminPage() {
  const session = await getRealLoSessionUser();
  if (!session) redirect('/lo/start');
  if (!isAdminEmail(session.user.email)) notFound();
  const service = createServiceRoleClient();
  if (!service) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set.');
  const now = new Date();
  const [overview, audit, applyHosts, flyers] = await Promise.all([
    loadAdminOverview(service, now),
    service
      .from('lo_admin_audit')
      .select('id, admin_email, profile_id, action, detail, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
    service.from('lo_company_apply_hosts').select('company_nmls_id, host').order('company_nmls_id').limit(1000),
    loadAdminFlyers(service, now).catch((error: unknown) => {
      console.error(error);
      return null;
    }),
  ]);
  return (
    <>
      <LoAccountNav active="admin" />
      <AdminDashboard
        overview={overview}
        audit={audit.error ? null : (audit.data ?? [])}
        applyHosts={applyHosts.error ? null : (applyHosts.data ?? [])}
        flyers={flyers}
        nowIso={now.toISOString()}
      />
    </>
  );
}
