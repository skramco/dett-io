import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoEditor } from '@/components/lo/LoEditor';
import { toLoDraftProfile } from '@/lib/lo/auth/slugClaim';
import type { LoCalculatorPick } from '@/lib/lo/profile';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Edit your loan officer page',
  robots: { index: false, follow: false },
};

export default async function LoEditPage() {
  const session = await getLoSessionUser();
  if (!session) redirect('/lo/start');

  const { data, error } = await session.supabase
    .from('lo_profiles')
    .select('*')
    .eq('owner_user_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) redirect('/lo/claim');

  const picksResult = await session.supabase
    .from('lo_profile_calculators')
    .select('calculator_slug, sort_order')
    .eq('profile_id', data.id)
    .order('sort_order', { ascending: true });
  if (picksResult.error) throw new Error(picksResult.error.message);

  const picks: LoCalculatorPick[] = (picksResult.data ?? []).map((row) => ({
    calculator_slug: row.calculator_slug,
    sort_order: row.sort_order,
  }));

  return <LoEditor initialProfile={toLoDraftProfile(data)} initialPicks={picks} />;
}
