import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { FlyerHero } from '@/components/lo/FlyerHero';
import { LoPageView } from '@/components/lo/LoPageView';
import { flyerCalculatorInputs } from '@/lib/lo/flyer';
import { flyerThroughDate, loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { propertyPageRedirectPath } from '@/lib/lo/propertyPages';

export const dynamic = 'force-dynamic';

type PageParams = { params: Promise<{ slug: string; pageId: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  const title =
    model.kind === 'live' && model.flyer ? `${model.flyer.address} · ${model.profile.fullName}` : 'Property flyer';
  return {
    title,
    description: 'Property details with mortgage estimates. Estimates only, not a loan offer or a commitment to lend.',
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: model.kind === 'live' && model.flyer?.photos[0] ? { title, images: [model.flyer.photos[0]] } : { title },
  };
}

/**
 * A co-branded property flyer. The listing sits above the officer's own
 * calculators, which open prefilled with the listing numbers. After 45 days
 * the link redirects to the officer page.
 */
export default async function PropertyFlyerPage({ params }: PageParams) {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  if (model.kind === 'expired') redirect(propertyPageRedirectPath(slug));
  if (model.kind === 'not-found') notFound();

  const flyer = model.flyer;
  return (
    <LoPageView
      profile={model.profile}
      picks={model.picks}
      slug={slug}
      shared={flyer ? { calculatorSlug: '', inputs: flyerCalculatorInputs(flyer) } : null}
      hero={
        flyer ? <FlyerHero flyer={flyer} profile={model.profile} throughDate={flyerThroughDate(model.expiresAt)} /> : null
      }
    />
  );
}
