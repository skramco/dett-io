import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoSignInForm } from '@/components/lo/LoSignInForm';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Loan officer sign-in',
  robots: { index: false, follow: false },
};

export default async function LoStartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getLoSessionUser();
  if (session) redirect('/lo/claim');
  const params = await searchParams;
  return (
    <LoFlowFrame>
      <LoSignInForm googleError={params.error === 'google'} />
    </LoFlowFrame>
  );
}
