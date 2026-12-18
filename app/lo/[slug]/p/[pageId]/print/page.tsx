import { withQrSource } from '@/lib/lo/analytics';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { FlyerPrintSheet } from '@/components/lo/flyer/FlyerPrintSheet';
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

const PAGE_CSS = `
@page { size: letter; margin: 0; }
body { margin: 0; background: #E9ECF1; }
.flyer-print-button { display:block; margin:16px auto; padding:10px 18px; font:600 14px Inter, system-ui, sans-serif; border-radius:6px; border:1px solid #CDD2DB; background:#fff; cursor:pointer; }
.flyer-print-frame { padding: 0 0 32px; }
.flyer-print-frame .fps { box-shadow: 0 4px 24px rgba(11,13,18,.12); }
@media print { body { background:#fff; } .flyer-print-button { display:none; } .flyer-print-frame { padding:0; } .flyer-print-frame .fps { box-shadow:none; } }
`;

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
      <style>{PAGE_CSS}</style>
      <PrintButton />
      <FlyerPrintSheet flyer={flyer} profile={profile} scenario={scenario} result={result} qrSvg={qrSvg} mode="sample" />
    </main>
  );
}
