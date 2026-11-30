import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoPageView } from '@/components/lo/LoPageView';
import { toPublicLoProfile } from '@/lib/lo/display';
import { loadLoCalculatorPicks } from '@/lib/lo/loadPicks';
import { loadPublishableLoProfile } from '@/lib/lo/loadProfile';

export const dynamic = 'force-dynamic';

type PageParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const row = await loadPublishableLoProfile(slug);
  const profile = row ? toPublicLoProfile(row) : null;
  const title = profile ? `${profile.fullName}, loan officer` : 'Loan officer';
  const description =
    profile?.tagline ??
    'Mortgage calculators. Estimates only, not a loan offer or a commitment to lend.';

  return {
    title,
    description,
    alternates: {
      canonical: `https://dett.io/lo/${slug}`,
    },
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    },
    openGraph: {
      title,
      description,
      url: `https://dett.io/lo/${slug}`,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

export default async function LoanOfficerPage({ params }: PageParams) {
  const { slug } = await params;
  const row = await loadPublishableLoProfile(slug);
  const profile = row ? toPublicLoProfile(row) : null;
  if (!profile || !row) notFound();
  const picks = await loadLoCalculatorPicks(row.id);

  return <LoPageView profile={profile} picks={picks} />;
}
