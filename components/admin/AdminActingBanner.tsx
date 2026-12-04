import { cookies } from 'next/headers';
import { StopActingButton } from '@/components/admin/StopActingButton';
import { ADMIN_ACT_AS_COOKIE } from '@/lib/admin/access';
import { getLoSessionUser } from '@/lib/supabase/server';

/**
 * Red bar across every LO page while a Dett.io admin is editing as an LO.
 * Renders nothing for a normal session.
 */
export async function AdminActingBanner() {
  const cookieStore = await cookies();
  if (!cookieStore.get(ADMIN_ACT_AS_COOKIE)?.value) return null;
  const session = await getLoSessionUser();
  if (!session?.user.actingAdmin) return null;
  return (
    <div
      role="status"
      data-testid="admin-acting-banner"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        background: '#B3261E',
        color: '#fff',
        padding: '10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        fontSize: 14,
      }}
    >
      <span>
        <b>Admin support mode.</b> You ({session.user.actingAdmin}) are editing as {session.user.email ?? 'this loan officer'}.
        Every save is logged. Payments, credits, plan changes and publishing are off.
      </span>
      <StopActingButton />
    </div>
  );
}
