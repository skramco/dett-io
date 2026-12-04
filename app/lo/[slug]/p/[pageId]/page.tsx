import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { FlyerHero } from '@/components/lo/FlyerHero';
import { LoPageBeacon } from '@/components/lo/LoPageBeacon';
import { LoPageView } from '@/components/lo/LoPageView';
import { FlyerLivePage } from '@/components/lo/flyer/FlyerLivePage';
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
 * A co-branded property flyer in the officer's brand color and logo. The
 * buyer runs their own numbers on the listing price, then prints or emails
 * them. After 45 days the link redirects to the officer page.
 */
export default async function PropertyFlyerPage({ params }: PageParams) {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  if (model.kind === 'expired') redirect(propertyPageRedirectPath(slug));
  if (model.kind === 'not-found') notFound();

  const flyer = model.flyer;
  if (flyer && flyer.listPrice !== null && flyer.listPrice > 0) {
    return (
      <>
        <LoPageBeacon slug={slug} kind="flyer_view" pageId={model.pageId} />
        <FlyerLivePage
        flyer={flyer}
        price={flyer.listPrice}
        profile={model.profile}
        picks={model.picks}
        slug={slug}
        pageId={model.pageId}
        />
      </>
    );
  }

  // Flyers published before list prices were required keep the older layout.
  return (
    <>
    <LoPageBeacon slug={slug} kind="flyer_view" pageId={model.pageId} />
    <LoPageView
      track
      profile={model.profile}
      picks={model.picks}
      slug={slug}
      shared={flyer ? { calculatorSlug: '', inputs: flyerCalculatorInputs(flyer) } : null}
      hero={
        flyer ? <FlyerHero flyer={flyer} profile={model.profile} throughDate={flyerThroughDate(model.expiresAt)} /> : null
      }
    />
    </>
  );
}
