import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { LoPageView } from '@/components/lo/LoPageView';
import { loadLoPageModel } from '@/lib/lo/loadLoPage';
import { loadPublicSharedResult } from '@/lib/lo/loadSharedResult';

export const dynamic = 'force-dynamic';

type PageParams = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug, id } = await params;
  const title = 'Saved calculator estimates';
  const description = 'Estimate for illustration. Not a loan offer, pre-approval or commitment to lend.';
  return {
    title,
    description,
    alternates: {
      canonical: `https://dett.io/lo/${slug}/r/${id}`,
    },
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    },
  };
}

export default async function SharedLoanOfficerResultPage({ params }: PageParams) {
  const { slug, id } = await params;
  const model = await loadLoPageModel(slug);
  if (model.kind !== 'public') notFound();
  // Saved results are a paid feature. A page on the free plan opens its main page instead.
  if (!model.profile.canShare) redirect(`/lo/${slug}`);
  const shared = await loadPublicSharedResult(slug, id);
  if (!shared) notFound();
  if (!model.picks.some((pick) => pick.slug === shared.calculatorSlug)) notFound();

  return (
    <LoPageView
      profile={model.profile}
      picks={model.picks}
      slug={slug}
      shared={{ calculatorSlug: shared.calculatorSlug, inputs: shared.inputs }}
    />
  );
}
