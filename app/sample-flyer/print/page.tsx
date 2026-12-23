import type { Metadata } from 'next';
import { FLYER_PRINT_PAGE_CSS, FlyerPrintSheet } from '@/components/lo/flyer/FlyerPrintSheet';
import { PrintButton } from '@/components/lo/PrintButton';
import { withQrSource } from '@/lib/lo/analytics';
import { computeFlyerScenario, defaultFlyerScenario } from '@/lib/lo/flyerPayment';
import { SAMPLE_FLYER, SAMPLE_FLYER_PRICE, SAMPLE_FLYER_URL, sampleFlyerProfile } from '@/lib/lo/sampleFlyer';
import { qrCodeSvg } from '@/lib/qr/qrCode';

export const metadata: Metadata = { title: 'Sample printed flyer' };

/** The sample flyer as a loan officer would print it. The QR opens the live sample. */
export default async function SamplePrintableFlyerPage() {
  const scenario = defaultFlyerScenario(SAMPLE_FLYER);
  const result = computeFlyerScenario(SAMPLE_FLYER_PRICE, scenario, SAMPLE_FLYER.address);
  const qrSvg = await qrCodeSvg(withQrSource(SAMPLE_FLYER_URL), { margin: 0 });
  return (
    <main className="flyer-print-frame">
      <style>{FLYER_PRINT_PAGE_CSS}</style>
      <PrintButton />
      <FlyerPrintSheet flyer={SAMPLE_FLYER} profile={sampleFlyerProfile()} scenario={scenario} result={result} qrSvg={qrSvg} mode="sample" />
    </main>
  );
}
