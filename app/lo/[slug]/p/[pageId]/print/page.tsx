import { withQrSource } from '@/lib/lo/analytics';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { FlyerPrintSheet, FLYER_PRINT_PAGE_CSS } from '@/components/lo/flyer/FlyerPrintSheet';
import { PrintButton } from '@/components/lo/PrintButton';
import { computeFlyerScenario, defaultFlyerScenario } from '@/lib/lo/flyerPayment';
import { loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { propertyPageRedirectPath } from '@/lib/lo/propertyPages';
import { loPropertyPageUrl } from '@/lib/lo/publicUrls';
import { qrCodeSvg } from '@/lib/qr/qrCode';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Printable property flyer',
  robots: { index: false, follow: false },
};

type PageParams = { params: Promise<{ slug: string; pageId: string }> };

/** Letter-size co-branded flyer with sample numbers. The QR opens the live page. */
export default async function PrintableFlyerPage({ params }: PageParams) {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  if (model.kind === 'expired') redirect(propertyPageRedirectPath(slug));
  if (model.kind === 'not-found' || !model.flyer || model.flyer.listPrice === null) notFound();

  const { flyer, profile } = model;
  const scenario = defaultFlyerScenario(flyer);
  const result = computeFlyerScenario(model.flyer.listPrice, scenario, flyer.address);
  // The QR keeps the short id link, which scans more reliably and redirects to the readable URL.
  const qrSvg = await qrCodeSvg(withQrSource(loPropertyPageUrl(slug, model.pageId)), { margin: 0 });

  return (
    <main className="flyer-print-frame">
      <style>{FLYER_PRINT_PAGE_CSS}</style>
      <PrintButton />
      <FlyerPrintSheet flyer={flyer} profile={profile} scenario={scenario} result={result} qrSvg={qrSvg} mode="sample" />
    </main>
  );
}
