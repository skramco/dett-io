/* eslint-disable @next/next/no-img-element */
import type { PublicLoProfile } from '@/lib/lo/display';
import {
  FLYER_PRINT_PAYMENT_FIGURES,
  LICENSING_LINE,
  NOT_A_COMMITMENT_LINE,
  TECHNOLOGY_LINE,
  equalHousingLabel,
  equalHousingLogoSrc,
  flyerQrBody,
  FLYER_QR_HEADING,
} from '@/lib/lo/compliance';
import { licensedInSentence, temporaryInSentence } from '@/lib/lo/stateFooter';
import { flyerGalleryPhotos, flyerPrintPhotos, flyerSaleLabel, type FlyerData } from '@/lib/lo/flyer';
import { aprText, type FlyerScenario, type FlyerScenarioResult } from '@/lib/lo/flyerPayment';
import { formatCurrency } from '@/lib/format';
import { RATE_SOURCE, RATES_AS_OF_LABEL } from '@/lib/rates/defaultRates';
import { BRAND_INK, brandColorTokens, mixHex } from '@/lib/theme/contrast';

/**
 * One letter-size co-branded flyer. Used by the printable page (sample
 * numbers) and by the live page's Print button (the buyer's numbers).
 * Plain markup and one style block, so it prints the same everywhere.
 */
export const FLYER_PRINT_CSS = `
.fps { --b:#196bc0; --bo:#fff; --bx:#196bc0; --bi:#0B2F5C; --bt:#EAF2FB; --bt2:#D6E6F7; --ink:#0B0D12; --mu:#5A616C; --ln:#E3E7EE;
  width: 8.5in; height: 11in; overflow:hidden; margin: 0 auto; background:#fff; color:var(--ink); font-family: Inter, system-ui, sans-serif;
  display:flex; flex-direction:column; -webkit-print-color-adjust:exact; print-color-adjust:exact; box-sizing:border-box; }
.fps * { box-sizing:border-box; }
.fps > * { flex:none; }
.fps-hero { flex:1 1 3.3in; min-height:2.4in; display:grid; grid-template-columns: 1fr 2.4in; gap:4px; }
.fps-hero.one { grid-template-columns: 1fr; }
.fps-main { position:relative; background:#3D4148 center/cover no-repeat; }
.fps-side { display:grid; grid-template-rows:1fr 1fr; gap:4px; }
.fps-side div { background:#9AA3AE center/cover no-repeat; }
.fps-side.one { grid-template-rows:1fr; }
.fps + .fps { margin-top:24px; break-before:page; page-break-before:always; }
.fps-gtop { display:flex; justify-content:space-between; align-items:center; padding:20px 24px 16px; background:var(--b); color:var(--bo); }
.fps-gprice { font-size:30px; font-weight:800; letter-spacing:-.02em; line-height:1.1; }
.fps-gaddr { font-size:14px; font-weight:600; margin-top:2px; }
.fps-glogo { max-height:40px; max-width:1.6in; background:#fff; border-radius:6px; padding:5px 8px; }
.fps-grid-photos { flex:1 1 auto !important; min-height:0; display:grid; gap:4px; padding:4px; grid-template-columns:1fr 1fr 1fr; grid-auto-rows:1fr; }
.fps-grid-photos.n1, .fps-grid-photos.n2, .fps-grid-photos.n3 { grid-template-columns:1fr; }
.fps-grid-photos.n4, .fps-grid-photos.n5, .fps-grid-photos.n6 { grid-template-columns:1fr 1fr; }
.fps-grid-photos div { background:#9AA3AE center/cover no-repeat; border-radius:2px; }
.fps-gfoot { font-size:9px; color:#3B414B; line-height:1.45; padding:10px 24px 14px; background:#F4F6F9; border-top:3px solid var(--b); }
.fps-gfoot b { font-size:12px; margin-right:8px; }
.fps-chip { position:absolute; top:18px; left:24px; background:#fff; color:var(--bx); font-weight:800; font-size:11px; letter-spacing:.14em; padding:7px 12px; border-radius:3px; }
.fps-pricebar { position:absolute; left:0; right:0; bottom:0; padding:60px 24px 18px; background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.66)); color:#fff; }
.fps-price { font-size:46px; font-weight:800; letter-spacing:-.02em; line-height:1; }
.fps-addr { font-size:17px; font-weight:600; margin-top:6px; }
.fps-facts { display:flex; background:var(--b); color:var(--bo); }
.fps-fact { flex:1; padding:8px 0; text-align:center; border-right:1px solid rgba(255,255,255,.22); }
.fps-fact:last-child { border-right:0; }
.fps-fact b { display:block; font-size:18px; font-weight:800; }
.fps-fact span { font-size:9.5px; letter-spacing:.12em; text-transform:uppercase; opacity:.85; }
.fps-body { padding:12px 24px 8px; display:flex; flex-direction:column; }
.fps-headline { font-size:13px; color:#2A2F38; margin:0 0 9px; }
.fps-h { font-size:10.5px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:var(--bx); margin:0 0 7px; }
.fps-grid { display:grid; grid-template-columns: 1.15fr 1fr 1.5in; gap:12px; }
.fps-grid + .fps-grid { margin-top:9px; }
.fps-grid.row2 { grid-template-columns: 1.15fr 1fr 1.25fr; }
.fps-card { border:1px solid var(--ln); border-radius:10px; padding:10px 12px 9px; }
.fps-monthly { font-size:29px; font-weight:800; letter-spacing:-.02em; line-height:1; }
.fps-monthly small { font-size:13px; font-weight:600; color:var(--mu); }
.fps-bar { display:flex; height:11px; border-radius:6px; overflow:hidden; margin:11px 0 9px; background:#EEF1F5; }
.fps-legend { display:grid; grid-template-columns:1fr auto; row-gap:3px; font-size:11.5px; }
.fps-legend i { display:inline-block; width:9px; height:9px; border-radius:2px; margin-right:6px; vertical-align:middle; }
.fps-v { text-align:right; font-weight:600; font-variant-numeric:tabular-nums; }
.fps table { width:100%; border-collapse:collapse; font-size:11.5px; font-variant-numeric:tabular-nums; }
.fps th { text-align:right; font-size:9px; letter-spacing:.08em; text-transform:uppercase; color:var(--mu); font-weight:700; padding:0 0 5px; }
.fps th:first-child, .fps td:first-child { text-align:left; }
.fps td { text-align:right; padding:4px 0; border-top:1px solid var(--ln); }
.fps tr.hl td { font-weight:800; color:var(--bi); }
.fps-income { margin-top:9px; background:var(--bt); border-radius:8px; padding:8px 10px; font-size:11.5px; color:var(--bi); }
.fps-income b { font-size:15px; display:block; }
.fps-qr { background:var(--bi); color:#fff; border-radius:10px; padding:12px 10px; text-align:center; display:flex; flex-direction:column; align-items:center; justify-content:center; }
.fps-qr .code { background:#fff; border-radius:6px; padding:5px; width:1.2in; height:1.2in; }
.fps-qr .code svg { width:100%; height:100%; display:block; }
.fps-qr b { font-size:13.5px; margin-top:9px; line-height:1.2; }
.fps-qr span { font-size:10px; opacity:.85; margin-top:4px; line-height:1.3; }
.fps-rates { display:flex; gap:7px; }
.fps-rate { flex:1; text-align:center; border-radius:8px; background:#F4F6F9; padding:8px 3px; }
.fps-rate.now { background:var(--b); color:var(--bo); }
.fps-rate span { display:block; font-size:9.5px; opacity:.85; line-height:1.3; }
.fps-rate b { display:block; font-size:16px; margin-top:2px; }
.fps-cash { display:grid; grid-template-columns:1fr auto; row-gap:5px; font-size:11.5px; font-variant-numeric:tabular-nums; }
.fps-cash .t { border-top:1px solid var(--ln); padding-top:6px; font-weight:800; font-size:14.5px; color:var(--bi); }
.fps-ask { border-radius:10px; border:2px dashed var(--bt2); padding:11px; font-size:10.5px; color:var(--bi); display:flex; flex-direction:column; justify-content:center; gap:5px; line-height:1.4; }
.fps-ask b { font-size:12.5px; }
.fps-home { display:grid; grid-template-columns:1fr auto; row-gap:6px; font-size:12.5px; font-variant-numeric:tabular-nums; }
.fps-home b { text-align:right; }
.fps-home.sm { font-size:11px; row-gap:4px; }
.fps-home.sm span { color:var(--mu); }
.fps-terms { font-size:10.5px; color:var(--mu); margin-top:5px; line-height:1.35; }
.fps-grid.lean { grid-template-columns: 1.15fr 1fr 1.9in; }
.fps-qr.lean .code { width:1.35in; height:1.35in; }
.fps-note { font-size:8.5px; color:var(--mu); margin:6px 0 0; line-height:1.35; }
.fps-team { margin-top:auto !important; display:grid; grid-template-columns:1fr 1fr; background:#F4F6F9; border-top:3px solid var(--b); }
.fps-team.solo { grid-template-columns:1fr; }
.fps-person { display:flex; gap:12px; align-items:center; padding:10px 24px; min-width:0; }
.fps-person + .fps-person { border-left:1px solid var(--ln); }
.fps-av { width:60px; height:60px; border-radius:50%; flex:none; display:grid; place-items:center; color:var(--bo); font-weight:800; font-size:19px; object-fit:cover; background:var(--b); }
.fps-logo { position:absolute; top:14px; right:16px; background:#fff; border-radius:6px; padding:6px 10px; height:44px; display:flex; align-items:center; }
.fps-logo img { max-height:32px; max-width:1.6in; display:block; }
.fps-role { font-size:9px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:var(--mu); }
.fps-name { font-size:15.5px; font-weight:800; margin-top:1px; }
.fps-meta { font-size:10.5px; color:#3B414B; line-height:1.4; overflow-wrap:anywhere; }
.fps-fine { font-size:7px; color:#6B7280; line-height:1.3; padding:5px 24px 8px; background:#F4F6F9; display:flex; gap:10px; align-items:flex-start; }
.fps-fine-text { flex:1; min-width:0; }
.fps-fine-text { column-count:2; column-gap:16px; }
.fps-fine-text p { margin:0 0 1px; break-inside:avoid; }
.fps-eho { width:34px; height:auto; flex-shrink:0; display:block; }
@media print { .fps { width:auto; height:10.98in; } .fps + .fps { margin-top:0; } }
`;

/** Page around the sheet on the printable flyer pages. */
export const FLYER_PRINT_PAGE_CSS = `
@page { size: letter; margin: 0; }
body { margin: 0; background: #E9ECF1; }
.flyer-print-button { display:block; margin:16px auto; padding:10px 18px; font:600 14px Inter, system-ui, sans-serif; border-radius:6px; border:1px solid #CDD2DB; background:#fff; cursor:pointer; }
.flyer-print-frame { padding: 0 0 32px; }
.flyer-print-frame .fps { box-shadow: 0 4px 24px rgba(11,13,18,.12); }
@media print { body { background:#fff; } .flyer-print-button { display:none; } .flyer-print-frame { padding:0; } .flyer-print-frame .fps { box-shadow:none; } }
`;

export const FLYER_PART_COLORS = { pi: 'var(--b)', tax: 'var(--b2)', ins: 'var(--b3)', hoa: 'var(--bi)', pmi: '#E39B2E' };
const COLORS = FLYER_PART_COLORS;

function money(value: number): string {
  return formatCurrency(Math.round(value));
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function Avatar({ name, url, color }: { name: string; url: string | null; color?: string }) {
  if (url) return <img className="fps-av" src={url} alt="" />;
  return (
    <div className="fps-av" style={color ? { background: color, color: '#fff' } : undefined}>
      {initials(name)}
    </div>
  );
}

/** The officer's brand color and its derived shades, as CSS variables. */
export function brandVars(primary: string | null | undefined): Record<string, string> {
  const tokens = brandColorTokens(primary);
  return {
    '--b': tokens.color,
    '--bo': tokens.on,
    '--bx': tokens.text,
    '--bi': mixHex(tokens.color, BRAND_INK, 0.55),
    '--bt': tokens.tint,
    '--bt2': tokens.tint2,
    '--b2': mixHex(tokens.color, '#ffffff', 0.4),
    '--b3': mixHex(tokens.color, '#ffffff', 0.68),
  };
}

function lotText(sqft: number): string {
  if (sqft >= 21_780) return `${(sqft / 43_560).toLocaleString('en-US', { maximumFractionDigits: 2 })} acres`;
  return `${Math.round(sqft).toLocaleString('en-US')} sq ft`;
}

/** Up to six home and ZIP facts from RentCast, for the flyer's small card. */
export function homeAndMarketRows(flyer: FlyerData): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  const d = flyer.details;
  const m = flyer.market;
  if (flyer.listPrice !== null && flyer.squareFootage) rows.push({ label: 'This home / sq ft', value: money(flyer.listPrice / flyer.squareFootage) });
  if (m?.medianPricePerSqft) rows.push({ label: 'ZIP median / sq ft', value: money(m.medianPricePerSqft) });
  if (m?.medianPrice) rows.push({ label: 'ZIP median price', value: money(m.medianPrice) });
  if (d?.daysOnMarket !== null && d?.daysOnMarket !== undefined) rows.push({ label: 'Days on market', value: String(d.daysOnMarket) });
  if (m?.medianDaysOnMarket) rows.push({ label: 'ZIP median days', value: String(m.medianDaysOnMarket) });
  if (d?.lotSize) rows.push({ label: 'Lot', value: lotText(d.lotSize) });
  if (m?.totalListings) rows.push({ label: 'Homes for sale in ZIP', value: m.totalListings.toLocaleString('en-US') });
  if (m?.medianRent) rows.push({ label: 'ZIP median rent', value: `${money(m.medianRent)}/mo` });
  if (d?.garageSpaces) rows.push({ label: 'Garage', value: `${d.garageSpaces} car` });
  if (d?.pool) rows.push({ label: 'Pool', value: 'Yes' });
  if (d?.propertyType) rows.push({ label: 'Type', value: d.propertyType });
  return rows.slice(0, 5);
}

function rateText(rate: number): string {
  return `${rate.toFixed(rate * 100 % 1 === 0 ? 2 : 3).replace(/0$/, '')}%`;
}

export function FlyerPrintSheet({
  flyer,
  profile,
  scenario,
  result,
  qrSvg,
  mode,
}: {
  flyer: FlyerData;
  profile: PublicLoProfile;
  scenario: FlyerScenario;
  result: FlyerScenarioResult;
  qrSvg: string;
  /** sample: the officer's printed flyer. buyer: a visitor's own numbers. */
  mode: 'sample' | 'buyer';
}) {
  /** Payment and rate figures, each rate with its estimated APR. See FLYER_PRINT_PAYMENT_FIGURES. */
  const paymentFigures: boolean = FLYER_PRINT_PAYMENT_FIGURES;
  const [main, ...side] = flyerPrintPhotos(flyer);
  const gallery = flyerGalleryPhotos(flyer);
  const parts = [
    { key: 'pi', label: 'Principal & interest', value: result.principalAndInterest, color: COLORS.pi },
    { key: 'tax', label: 'Property tax', value: result.propertyTax, color: COLORS.tax },
    { key: 'ins', label: 'Homeowners insurance', value: result.insurance, color: COLORS.ins },
    { key: 'pmi', label: 'Mortgage insurance (PMI)', value: result.pmi, color: COLORS.pmi },
    { key: 'hoa', label: 'HOA', value: result.hoa, color: COLORS.hoa },
  ].filter((part) => part.value > 0);
  const step = result.rateMoves[2] ? Math.round(result.rateMoves[2].monthlyTotal - result.monthlyTotal) : 0;
  const facts = [
    flyer.bedrooms !== null ? { v: flyer.bedrooms === 0 ? 'Studio' : String(flyer.bedrooms), l: 'Beds' } : null,
    flyer.bathrooms !== null ? { v: flyer.bathrooms.toLocaleString('en-US', { maximumFractionDigits: 1 }), l: 'Baths' } : null,
    flyer.squareFootage !== null ? { v: Math.round(flyer.squareFootage).toLocaleString('en-US'), l: 'Sq ft' } : null,
    flyer.yearBuilt !== null ? { v: String(flyer.yearBuilt), l: 'Built' } : null,
    flyer.hoaMonthly !== null ? { v: money(flyer.hoaMonthly), l: 'HOA / mo' } : null,
  ].filter((fact): fact is { v: string; l: string } => fact !== null);
  const loFirst = profile.fullName.split(/\s+/)[0] ?? profile.fullName;
  const months = scenario.termYears * 12;
  const assumptions = `${mode === 'sample' ? 'Sample numbers, not a quote' : 'Your numbers, not a quote'}: ${money(result.price)} list price, ${scenario.downPercent}% (${money(result.downPayment)}) down, ${money(result.loanAmount)} loan, ${scenario.termYears}-year fixed at ${rateText(scenario.rate)}${mode === 'sample' ? ` (${RATE_SOURCE.shortName}, ${RATES_AS_OF_LABEL})` : ''}, ${aprText(result.apr)} estimated APR, ${months} monthly payments, ${scenario.creditScore} credit score. APRs are Dett estimates that assume ${money(result.financeCharges)} in lender fees, prepaid interest and upfront mortgage insurance at ${scenario.downPercent}% down; your lender's APR may differ. Payments include ${money(scenario.propertyTaxAnnual)}/yr property tax, ${money(scenario.insuranceAnnual)}/yr insurance and ${money(scenario.hoaMonthly)}/mo HOA, and under 20% down, estimated mortgage insurance. Rates and payments change daily. Closing costs are estimates. Income assumes housing at 28% of gross income.`;
  const extras = homeAndMarketRows(flyer);

  return (
    <>
    <article className="fps" style={brandVars(profile.primaryColor)}>
      <style>{FLYER_PRINT_CSS}</style>
      <div className={`fps-hero${side.length ? '' : ' one'}`}>
        <div className="fps-main" style={main ? { backgroundImage: `url("${main}")` } : undefined}>
          <div className="fps-chip">{flyerSaleLabel(flyer)}</div>
          {profile.logoUrl ? (
            <div className="fps-logo">
              <img src={profile.logoUrl} alt="" />
            </div>
          ) : null}
          <div className="fps-pricebar">
            <div className="fps-price">{money(result.price)}</div>
            <div className="fps-addr">{flyer.address}</div>
          </div>
        </div>
        {side.length ? (
          <div className={`fps-side${side.length === 1 ? ' one' : ''}`}>
            {side.map((photo) => (
              <div key={photo} style={{ backgroundImage: `url("${photo}")` }} />
            ))}
          </div>
        ) : null}
      </div>
      {facts.length ? (
        <div className="fps-facts">
          {facts.map((fact) => (
            <div key={fact.l} className="fps-fact">
              <b>{fact.v}</b>
              <span>{fact.l}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="fps-body">
        {flyer.headline ? <p className="fps-headline">{flyer.headline}</p> : null}
        {paymentFigures ? (
          <>
          <div className="fps-grid">
            <div className="fps-card">
              <div className="fps-h">Estimated monthly cost</div>
              <div className="fps-monthly">
                {money(result.monthlyTotal)} <small>/ mo</small>
              </div>
              <div className="fps-terms" data-flyer-apr="">
                {rateText(scenario.rate)} rate · {aprText(result.apr)} APR (est.)
                <br />
                {scenario.termYears}-year fixed · {scenario.downPercent}% down · {months} payments
              </div>
              <div className="fps-bar">
                {parts.map((part) => (
                  <div key={part.key} style={{ width: `${(part.value / result.monthlyTotal) * 100}%`, background: part.color }} />
                ))}
              </div>
              <div className="fps-legend">
                {parts.map((part) => [
                  <div key={`${part.key}-l`}>
                    <i style={{ background: part.color }} />
                    {part.label}
                  </div>,
                  <div key={`${part.key}-v`} className="fps-v">
                    {money(part.value)}
                  </div>,
                ])}
              </div>
            </div>
            <div className="fps-card">
              <div className="fps-h">Down payment options</div>
              <table>
                <thead>
                  <tr>
                    <th>Down</th>
                    <th>Cash down</th>
                    <th>Monthly</th>
                    <th>APR (est.)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.downOptions.map((option) => (
                    <tr key={option.percent} className={option.percent === scenario.downPercent ? 'hl' : undefined}>
                      <td>{option.percent}%</td>
                      <td>{money(option.downPayment)}</td>
                      <td>{money(option.monthlyTotal)}</td>
                      <td>{aprText(option.apr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="fps-income">
                Income to qualify at {scenario.downPercent}% down
                <b>about {money(Math.round(result.incomeToQualify / 1000) * 1000)} / yr</b>
              </div>
            </div>
            <div className="fps-qr">
              <div className="code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <b>{mode === 'sample' ? 'Run your own numbers' : 'Reopen my numbers'}</b>
              <span>{mode === 'sample' ? 'Scan to change the down payment, rate and more for this home' : 'Scan to pick up where you left off'}</span>
            </div>
          </div>
          <div className="fps-grid row2">
            <div className="fps-card">
              <div className="fps-h">If rates move</div>
              <div className="fps-rates">
                {result.rateMoves.map((move) => (
                  <div key={move.rate} className={`fps-rate${move.current ? ' now' : ''}`}>
                    <span>
                      {rateText(move.rate)} rate
                      <br />
                      {aprText(move.apr)} APR
                    </span>
                    <b>{money(move.monthlyTotal)}</b>
                  </div>
                ))}
              </div>
              {step > 0 ? <p className="fps-note">Every 0.5% is about {money(step)} a month on this home.</p> : null}
            </div>
            <div className="fps-card">
              <div className="fps-h">Cash to close</div>
              <div className="fps-cash">
                <div>Down payment</div>
                <div>{money(result.downPayment)}</div>
                <div>Est. closing costs</div>
                <div>{money(result.closingCosts)}</div>
                <div className="t">Total</div>
                <div className="t">{money(result.cashToClose)}</div>
              </div>
            </div>
            {extras.length ? (
              <div className="fps-card">
                <div className="fps-h">{flyer.market ? `Home & ZIP ${flyer.market.zipCode}` : 'About this home'}</div>
                <div className="fps-home sm">
                  {extras.map((row) => [<span key={`${row.label}-l`}>{row.label}</span>, <b key={`${row.label}-v`}>{row.value}</b>])}
                </div>
              </div>
            ) : (
              <div className="fps-ask">
                <b>Ask {loFirst} about</b>
                Lower down payment programs, rate buydowns and seller credits on this home.
              </div>
            )}
          </div>
          <p className="fps-note">{assumptions}</p>
          </>
        ) : (
          <div className="fps-grid lean">
            <div className="fps-card">
              <div className="fps-h">From the listing</div>
              <div className="fps-home">
                <span>List price</span>
                <b>{money(flyer.listPrice ?? result.price)}</b>
                {flyer.annualPropertyTax !== null ? (
                  <>
                    <span>Property taxes / yr</span>
                    <b>{money(flyer.annualPropertyTax)}</b>
                  </>
                ) : null}
                {flyer.hoaMonthly !== null ? (
                  <>
                    <span>HOA / mo</span>
                    <b>{money(flyer.hoaMonthly)}</b>
                  </>
                ) : null}
              </div>
            </div>
            <div className="fps-ask">
              <b>Ask {loFirst} about</b>
              Loan programs, down payment options and what it takes to buy this home.
            </div>
            <div className="fps-qr lean" data-flyer-qr="">
              <div className="code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <b>{FLYER_QR_HEADING}</b>
              <span>{flyerQrBody(profile.fullName)}</span>
            </div>
          </div>
        )}
      </div>

      <div className={`fps-team${flyer.realtor ? '' : ' solo'}`}>
        <div className="fps-person">
          <Avatar name={profile.fullName} url={profile.photoUrl} />
          <div style={{ minWidth: 0 }}>
            <div className="fps-role">Your loan officer</div>
            <div className="fps-name">{profile.fullName}</div>
            <div className="fps-meta">
              {[profile.companyLine, `NMLS #${profile.nmlsId}`].filter(Boolean).join(' · ')}
              <br />
              {[profile.phone, profile.email].filter(Boolean).join(' · ')}
            </div>
          </div>
        </div>
        {flyer.realtor ? (
          <div className="fps-person">
            <Avatar name={flyer.realtor.name} url={flyer.realtor.photoUrl} color="#3B414B" />
            <div style={{ minWidth: 0 }}>
              <div className="fps-role">Listing agent</div>
              <div className="fps-name">{flyer.realtor.name}</div>
              <div className="fps-meta">
                {[flyer.realtor.brokerage, flyer.realtor.license ? `License ${flyer.realtor.license}` : null].filter(Boolean).join(' · ')}
                <br />
                {[flyer.realtor.phone, flyer.realtor.email].filter(Boolean).join(' · ')}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <div className="fps-fine">
        <img className="fps-eho" src={equalHousingLogoSrc(profile.equalHousingVariant)} alt={equalHousingLabel(profile.equalHousingVariant)} />
        <div className="fps-fine-text">
          <p>
            {flyer.photoSource === 'listing' ? 'Listing photos courtesy of the listing brokerage. ' : ''}
            Listing details come from third-party sources and may change.{' '}
            {flyer.market ? `ZIP statistics from RentCast${flyer.market.asOf ? `, as of ${flyer.market.asOf}` : ''}. ` : ''}
            {paymentFigures ? 'Estimates are for illustration only, not a loan offer or pre-approval. ' : ''}
            {NOT_A_COMMITMENT_LINE}
          </p>
          <FlyerStateLines profile={profile} />
          <p>
            {equalHousingLabel(profile.equalHousingVariant)}. {LICENSING_LINE} {TECHNOLOGY_LINE}
          </p>
        </div>
      </div>
    </article>
    {gallery.length ? (
      <article className="fps fps-gallery" style={brandVars(profile.primaryColor)} data-flyer-gallery="">
        <div className="fps-gtop">
          <div>
            <div className="fps-gprice">{money(result.price)}</div>
            <div className="fps-gaddr">{flyer.address}</div>
          </div>
          {profile.logoUrl ? <img className="fps-glogo" src={profile.logoUrl} alt="" /> : null}
        </div>
        <div className={`fps-grid-photos n${Math.min(gallery.length, 9)}`}>
          {gallery.map((photo) => (
            <div key={photo} style={{ backgroundImage: `url("${photo}")` }} />
          ))}
        </div>
        <div className="fps-gfoot">
          <b>{profile.fullName}</b>
          {[profile.companyLine, `NMLS #${profile.nmlsId}`, profile.phone, profile.email].filter(Boolean).join(' · ')}
          {flyer.realtor ? (
            <>
              <br />
              Listing agent: {[flyer.realtor.name, flyer.realtor.brokerage, flyer.realtor.phone].filter(Boolean).join(' · ')}
            </>
          ) : null}
          <br />
          {flyer.photoSource === 'listing' ? 'Listing photos courtesy of the listing brokerage. ' : ''}
          {equalHousingLabel(profile.equalHousingVariant)}. {LICENSING_LINE} {TECHNOLOGY_LINE}
        </div>
      </article>
    ) : null}
    </>
  );
}

/** State licensing fine print from the state rules (company and NMLS IDs written once). */
export function flyerStateText(profile: PublicLoProfile): string[] {
  const compact = profile.stateFooter;
  const lines: string[] = [];
  if (compact) {
    lines.push([compact.identity, ...compact.contact].filter(Boolean).join(' '));
    const sentences = [licensedInSentence(compact.name, compact.licensedIn), temporaryInSentence(compact.temporaryIn)].filter(Boolean);
    if (sentences.length) lines.push(sentences.join(' '));
    for (const note of compact.stateNotes) lines.push(`${note.code}: ${note.text}`);
  } else {
    const company = [profile.companyLegalName, profile.companyNmlsId ? `NMLS ID #${profile.companyNmlsId}` : null]
      .filter(Boolean)
      .join(', ');
    if (company) lines.push(`${company}.`);
    if (profile.companyContactLine) lines.push(profile.companyContactLine);
    for (const line of profile.stateDisclosureLines) lines.push(`${line.code}: ${line.text}`);
  }
  if (profile.texasNotice) lines.push(profile.texasNotice);
  return lines;
}

function FlyerStateLines({ profile }: { profile: PublicLoProfile }) {
  return (
    <>
      {flyerStateText(profile).map((line) => (
        <p key={line} data-flyer-state-line="">
          {line}
        </p>
      ))}
    </>
  );
}
