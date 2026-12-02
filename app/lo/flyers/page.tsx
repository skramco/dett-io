import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { FlyerStudio, type FlyerListItem } from '@/components/lo/flyers/FlyerStudio';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { sanitizeFlyer } from '@/lib/lo/flyer';
import { loSubscriptionAllowsPublish } from '@/lib/lo/profile';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Property flyers',
  robots: { index: false, follow: false },
};

export default async function LoFlyersPage() {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');

  const { data: profile, error } = await session.supabase
    .from('lo_profiles')
    .select('id, slug, published, billing_exempt, subscription_status')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile) redirect('/lo/claim');

  const [ledger, pages] = await Promise.all([
    session.supabase.from('lo_credit_ledger').select('amount_cents').eq('profile_id', profile.id),
    session.supabase
      .from('lo_property_pages')
      .select('id, published_at, expires_at, flyer')
      .eq('profile_id', profile.id)
      .order('published_at', { ascending: false })
      .limit(200),
  ]);
  const creditCents = ledger.error ? 0 : (ledger.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const flyers: FlyerListItem[] = (pages.data ?? []).map((row) => ({
    id: row.id,
    publishedAt: row.published_at,
    expiresAt: row.expires_at,
    address: (row.flyer ? sanitizeFlyer(row.flyer)?.address : null) ?? 'Property page',
  }));

  const exempt = profile.billing_exempt === true;
  return (
    <LoFlowFrame>
      <FlyerStudio
        slug={profile.slug}
        live={profile.published === true}
        canPublish={exempt || loSubscriptionAllowsPublish({ billing_exempt: false, subscription_status: profile.subscription_status })}
        exempt={exempt}
        creditCents={creditCents}
        initialFlyers={flyers}
      />
    </LoFlowFrame>
  );
}
