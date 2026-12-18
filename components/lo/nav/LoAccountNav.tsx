import { isAdminEmail } from '@/lib/admin/access';
import { getLoSessionUser } from '@/lib/supabase/server';
import { LoAccountNavBar, type LoNavSection } from './LoAccountNavBar';

export type { LoNavSection };

/**
 * The signed-in loan officer's menu: Dashboard, Edit page, Flyers, their live
 * page, Admin for Dett.io admins, and Sign out. Renders nothing when signed out.
 */
export async function LoAccountNav({ active }: { active: LoNavSection }) {
  const session = await getLoSessionUser();
  if (!session) return null;
  const { data } = await session.supabase
    .from('lo_profiles')
    .select('slug, published')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  const admin = isAdminEmail(session.user.actingAdmin ?? session.user.email);
  return (
    <LoAccountNavBar
      active={active}
      hasProfile={Boolean(data)}
      liveHref={data?.published && data.slug ? `/lo/${data.slug}` : null}
      admin={admin}
      email={session.user.actingAdmin ?? session.user.email}
    />
  );
}
