import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { FlyerStudio, type FlyerListItem } from '@/components/lo/flyers/FlyerStudio';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { sanitizeFlyer } from '@/lib/lo/flyer';
import { freeFlyersLeft } from '@/lib/lo/flyerPricing';
import { loNmlsVerified } from '@/lib/lo/profile';
import { loHasFeature, loPlanTier } from '@/lib/lo/tier';
import { freeFlyersUsed } from '@/lib/stripe/ledger';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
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
    .select('id, slug, published, billing_exempt, subscription_status, nmls_manually_verified, nmls_verified_id, individual_nmls_id')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile) redirect('/lo/claim');

  const tier = loPlanTier(profile);
  const exempt = tier === 'exempt';
  const service = createServiceRoleClient();
  const [ledger, pages, freeUsed] = await Promise.all([
    session.supabase.from('lo_credit_ledger').select('amount_cents').eq('profile_id', profile.id),
    session.supabase
      .from('lo_property_pages')
      .select('id, published_at, expires_at, flyer')
      .eq('profile_id', profile.id)
      .order('published_at', { ascending: false })
      .limit(200),
    // Counted per NMLS ID across every account, so the service role reads it.
    service && profile.nmls_verified_id ? freeFlyersUsed(service, profile.nmls_verified_id).catch(() => null) : Promise.resolve(null),
  ]);
  const creditCents = ledger.error ? 0 : (ledger.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const flyers: FlyerListItem[] = (pages.data ?? []).map((row) => {
    const data = row.flyer ? sanitizeFlyer(row.flyer) : null;
    return {
      id: row.id,
      publishedAt: row.published_at,
      expiresAt: row.expires_at,
      address: data?.address ?? 'Property page',
      mlsNumber: data?.mlsNumber ?? null,
      photos: data?.photos ?? [],
      printPhotos: data?.printPhotos ?? [],
      printGallery: data?.printGallery ?? false,
      galleryPhotos: data?.galleryPhotos ?? [],
    };
  });

  return (
    <LoFlowFrame nav="flyers">
      <FlyerStudio
        slug={profile.slug}
        live={profile.published === true}
        paidPlan={loHasFeature(tier, 'flyers')}
        freePlan={tier === 'free'}
        nmlsVerified={exempt || (Boolean(profile.nmls_verified_id) && loNmlsVerified(profile))}
        exempt={exempt}
        freeLeft={freeUsed === null ? null : freeFlyersLeft(freeUsed)}
        creditCents={Math.max(0, creditCents)}
        initialFlyers={flyers}
      />
    </LoFlowFrame>
  );
}
