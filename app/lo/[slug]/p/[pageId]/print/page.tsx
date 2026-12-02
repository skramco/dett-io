import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PrintButton } from '@/components/lo/PrintButton';
import { formatCurrency } from '@/lib/format';
import { LICENSING_LINE, NOT_A_COMMITMENT_LINE, TECHNOLOGY_LINE, equalHousingLabel } from '@/lib/lo/compliance';
import { FLYER_DATA_DISCLAIMER, flyerFactLine } from '@/lib/lo/flyer';
import { flyerThroughDate, loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { propertyPageRedirectPath } from '@/lib/lo/propertyPages';
import { loPropertyPageUrl } from '@/lib/lo/publicUrls';
import { qrCodeSvg } from '@/lib/qr/qrCode';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Printable property flyer',
  robots: { index: false, follow: false },
};

type PageParams = { params: Promise<{ slug: string; pageId: string }> };

const CSS = `
@page { size: letter; margin: 0.4in; }
.flyer-sheet { max-width: 8.1in; margin: 0 auto; background: #fff; color: #111827; font-size: 13px; line-height: 1.4; }
.flyer-bar { height: 10px; border-radius: 4px; }
.flyer-photos { display: grid; grid-template-columns: 2fr 1fr; gap: 6px; margin-top: 10px; }
.flyer-photos img { width: 100%; height: 100%; object-fit: cover; border-radius: 6px; display: block; }
.flyer-photos .main { aspect-ratio: 4 / 3; }
.flyer-photos .side { display: grid; grid-template-rows: 1fr 1fr; gap: 6px; }
.flyer-row { display: flex; gap: 16px; align-items: flex-start; justify-content: space-between; margin-top: 14px; }
.flyer-price { font-size: 30px; font-weight: 800; letter-spacing: -0.02em; margin: 0; }
.flyer-address { font-size: 17px; font-weight: 600; margin: 2px 0 0; }
.flyer-muted { color: #4B5563; }
.flyer-stats { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.flyer-stat { background: #F3F4F6; border-radius: 6px; padding: 6px 10px; }
.flyer-stat b { display: block; font-size: 14px; }
.flyer-qr { text-align: center; flex: none; width: 1.7in; }
.flyer-qr svg { width: 1.6in; height: 1.6in; display: block; margin: 0 auto; }
.flyer-people { display: flex; gap: 16px; margin-top: 16px; padding-top: 12px; border-top: 1px solid #E5E7EB; }
.flyer-person { display: flex; gap: 10px; flex: 1; min-width: 0; }
.flyer-person img, .flyer-person .ph { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; flex: none; background: #E5E7EB; }
.flyer-role { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #6B7280; }
.flyer-name { font-weight: 700; font-size: 15px; }
.flyer-bio { margin-top: 4px; font-size: 10.5px; color: #374151; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.flyer-fine { margin-top: 14px; font-size: 9px; color: #6B7280; }
.flyer-print-button { display: block; margin: 16px auto; padding: 10px 18px; font: inherit; font-weight: 600; border-radius: 6px; border: 1px solid #D1D5DB; background: #fff; cursor: pointer; }
@media print { .flyer-print-button { display: none; } body { background: #fff !important; } }
`;

/** Letter-size printable flyer with the flyer's own QR code. */
export default async function PrintableFlyerPage({ params }: PageParams) {
  const { slug, pageId } = await params;
  const model = await loadFlyerPage(slug, pageId);
  if (model.kind === 'expired') redirect(propertyPageRedirectPath(slug));
  if (model.kind === 'not-found' || !model.flyer) notFound();

  const { flyer, profile } = model;
  const url = loPropertyPageUrl(slug, model.pageId);
  const qr = await qrCodeSvg(url);
  const facts = flyerFactLine(flyer);
  const [main, ...rest] = flyer.photos;
  const side = rest.slice(0, 2);
  const brand = profile.primaryColor;

  return (
    <main style={{ background: '#F3F4F6', minHeight: '100vh', padding: '16px 0' }}>
      <style>{CSS}</style>
      <PrintButton />
      <article className="flyer-sheet" style={{ padding: '0.3in' }}>
        <div className="flyer-bar" style={{ background: brand }} />

        {main ? (
          <div className="flyer-photos" style={side.length ? undefined : { gridTemplateColumns: '1fr' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="main" src={main} alt={`Photo of ${flyer.address}`} />
            {side.length ? (
              <div className="side">
                {side.map((photo) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={photo} src={photo} alt="" />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flyer-row">
          <div style={{ minWidth: 0 }}>
            {flyer.listPrice !== null ? <p className="flyer-price">{formatCurrency(flyer.listPrice)}</p> : null}
            <p className="flyer-address">{flyer.address}</p>
            {facts.length ? <p className="flyer-muted" style={{ margin: '2px 0 0' }}>{facts.join(' · ')}</p> : null}
            {flyer.headline ? <p style={{ margin: '8px 0 0' }}>{flyer.headline}</p> : null}
            <div className="flyer-stats">
              {flyer.annualPropertyTax !== null ? (
                <div className="flyer-stat">
                  Property tax / yr<b>{formatCurrency(flyer.annualPropertyTax)}</b>
                </div>
              ) : null}
              {flyer.hoaMonthly !== null ? (
                <div className="flyer-stat">
                  HOA / mo<b>{formatCurrency(flyer.hoaMonthly)}</b>
                </div>
              ) : null}
            </div>
          </div>
          <div className="flyer-qr">
            <div dangerouslySetInnerHTML={{ __html: qr }} />
            <div style={{ fontWeight: 700, marginTop: 4 }}>Scan to run the numbers</div>
            <div className="flyer-muted" style={{ fontSize: 11 }}>Payment estimates for this home</div>
          </div>
        </div>

        <div className="flyer-people">
          <div className="flyer-person">
            {profile.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photoUrl} alt="" />
            ) : (
              <div className="ph" />
            )}
            <div style={{ minWidth: 0 }}>
              <div className="flyer-role">Loan officer</div>
              <div className="flyer-name">{profile.fullName}</div>
              <div className="flyer-muted">{profile.companyLine}</div>
              <div className="flyer-muted">NMLS #{profile.nmlsId}</div>
              {profile.phone ? <div>{profile.phone}</div> : null}
              {profile.email ? <div>{profile.email}</div> : null}
            </div>
          </div>
          {flyer.realtor ? (
            <div className="flyer-person">
              {flyer.realtor.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={flyer.realtor.photoUrl} alt="" />
              ) : (
                <div className="ph" />
              )}
              <div style={{ minWidth: 0 }}>
                <div className="flyer-role">Listing agent</div>
                <div className="flyer-name">{flyer.realtor.name}</div>
                {flyer.realtor.brokerage ? <div className="flyer-muted">{flyer.realtor.brokerage}</div> : null}
                {flyer.realtor.license ? <div className="flyer-muted">License {flyer.realtor.license}</div> : null}
                {flyer.realtor.phone ? <div>{flyer.realtor.phone}</div> : null}
                {flyer.realtor.email ? <div>{flyer.realtor.email}</div> : null}
                {flyer.realtor.bio ? <div className="flyer-bio">{flyer.realtor.bio}</div> : null}
              </div>
            </div>
          ) : null}
        </div>

        <p className="flyer-fine">
          {flyer.photoSource === 'listing' ? 'Listing photos courtesy of the listing brokerage. ' : ''}
          {FLYER_DATA_DISCLAIMER} {NOT_A_COMMITMENT_LINE} {profile.companyLegalName}
          {profile.companyNmlsId ? `, NMLS #${profile.companyNmlsId}` : ''}. {equalHousingLabel(profile.equalHousingVariant)}.{' '}
          {LICENSING_LINE} {TECHNOLOGY_LINE} Online version available through {flyerThroughDate(model.expiresAt)}.
        </p>
      </article>
    </main>
  );
}
