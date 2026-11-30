import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoSetup } from '@/components/lo/LoSetup';
import { isEqualHousingVariant, type LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Claim your loan officer page',
  robots: { index: false, follow: false },
};

const DRAFT_COLUMNS =
  'id, slug, full_name, tagline, phone, email, company_legal_name, company_dba, equal_housing_variant';

export default async function LoClaimPage() {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');

  const { data, error } = await session.supabase
    .from('lo_profiles')
    .select(DRAFT_COLUMNS)
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const initialProfile: LoDraftProfile | null = data
    ? {
        id: data.id,
        slug: data.slug,
        full_name: data.full_name,
        tagline: data.tagline,
        phone: data.phone,
        email: data.email,
        company_legal_name: data.company_legal_name,
        company_dba: data.company_dba,
        equal_housing_variant: isEqualHousingVariant(data.equal_housing_variant)
          ? data.equal_housing_variant
          : 'opportunity',
      }
    : null;

  return <LoSetup initialProfile={initialProfile} />;
}
