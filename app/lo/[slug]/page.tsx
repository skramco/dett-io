import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoPageBeacon } from '@/components/lo/LoPageBeacon';
import { LoPageView } from '@/components/lo/LoPageView';
import { loadLoPageModel } from '@/lib/lo/loadLoPage';

export const dynamic = 'force-dynamic';

type PageParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const model = await loadLoPageModel(slug);
  const profile = model.kind === 'not-found' ? null : model.profile;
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
  const model = await loadLoPageModel(slug);
  if (model.kind === 'not-found') notFound();

  const preview = model.kind === 'preview';
  return (
    <>
      {preview ? null : <LoPageBeacon slug={slug} kind="page_view" />}
      <LoPageView profile={model.profile} picks={model.picks} slug={slug} preview={preview} track={!preview} />
    </>
  );
}
