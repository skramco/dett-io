import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { FlyerHero } from '@/components/lo/FlyerHero';
import { LoPageBeacon } from '@/components/lo/LoPageBeacon';
import { LoPageView } from '@/components/lo/LoPageView';
import { FlyerLivePage } from '@/components/lo/flyer/FlyerLivePage';
import { flyerCalculatorInputs, isDemoFlyer } from '@/lib/lo/flyer';
import { flyerJsonLd, flyerSeoDescription, flyerSeoTitle, inlineJsonLd } from '@/lib/lo/flyerSeo';
import { flyerPathSegment } from '@/lib/lo/flyerUrl';
import { flyerThroughDate, loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { propertyPageRedirectPath } from '@/lib/lo/propertyPages';
import { loPropertyPagePath, loPropertyPageUrl } from '@/lib/lo/publicUrls';

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;
type PageParams = { params: Promise<{ slug: string; pageId: string }>; searchParams?: Promise<SearchParams> };

const NO_INDEX = { index: false, follow: false, googleBot: { index: false, follow: false } } as const;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  if (model.kind !== 'live' || !model.flyer) {
    return { title: 'Property flyer', robots: NO_INDEX };
  }
  const { flyer, profile } = model;
  // Demo flyers (MLS number DEMO-...) are for walkthroughs, not real listings: keep them out of search.
  if (isDemoFlyer(flyer)) return { title: flyerSeoTitle(flyer), robots: NO_INDEX };
  const title = flyerSeoTitle(flyer);
  const description = flyerSeoDescription(flyer, profile);
  const url = loPropertyPageUrl(slug, model.pageId, flyer);
  const images = flyer.photos[0] ? [flyer.photos[0]] : undefined;
  return {
    // Absolute: the address and MLS number lead, without the site suffix pushing them out of the snippet.
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    // Live flyers are public listings, so search engines may index them. Expired ones redirect away.
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: { type: 'website', title, description, url, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images },
  };
}

function queryString(search: SearchParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (value !== undefined) query.append(key, value);
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

/**
 * A co-branded property flyer in the officer's brand color and logo. The
 * buyer runs their own numbers on the listing price, then prints or emails
 * them. After 45 days the link redirects to the officer page.
 */
export default async function PropertyFlyerPage({ params, searchParams }: PageParams) {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  if (model.kind === 'expired') redirect(propertyPageRedirectPath(slug));
  if (model.kind === 'not-found') notFound();

  const flyer = model.flyer;
  // One URL per flyer: a bare id (older links, QR codes) or an outdated slug moves to the readable one.
  if (flyer && decodeURIComponent(pageId) !== flyerPathSegment(model.pageId, flyer)) {
    permanentRedirect(`${loPropertyPagePath(slug, model.pageId, flyer)}${queryString((await searchParams) ?? {})}`);
  }

  if (flyer && flyer.listPrice !== null && flyer.listPrice > 0) {
    const demo = isDemoFlyer(flyer);
    const jsonLd = flyerJsonLd({
      flyer,
      profile: model.profile,
      url: loPropertyPageUrl(slug, model.pageId, flyer),
      expiresAt: model.expiresAt,
    });
    return (
      <>
        {demo ? null : <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: inlineJsonLd(jsonLd) }} />}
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
