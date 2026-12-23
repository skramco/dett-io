'use client';

import { Box, CssBaseline, Dialog, GlobalStyles, ThemeProvider, Typography } from '@mui/material';
import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { useCallPopup } from '@/components/lo/CallPopup';
import { ContactActions } from '@/components/lo/ContactActions';
import { LoIllustrationLabel } from '@/components/lo/LoIllustrationLabel';
import { LoCalculatorWorkspace } from '@/components/lo/LoCalculatorWorkspace';
import { LoComplianceFooter } from '@/components/lo/LoComplianceFooter';
import { ShareSheet } from '@/components/lo/ShareSheet';
import { useFlyerEmailPopup } from '@/components/lo/flyer/FlyerEmailPopup';
import { FLYER_PART_COLORS, FlyerPrintSheet, brandVars } from '@/components/lo/flyer/FlyerPrintSheet';
import { FlyerStickyBar } from '@/components/lo/flyer/FlyerStickyBar';
import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { emailMailtoHref, phoneTelHref, type PublicLoProfile } from '@/lib/lo/display';
import { FLYER_PAYMENT_FIGURES } from '@/lib/lo/compliance';
import { flyerCalculatorInputs, flyerSaleLabel, type FlyerData } from '@/lib/lo/flyer';
import {
  FLYER_CREDIT_SCORES,
  FLYER_INCOME_PARAM,
  FLYER_TERMS,
  aprText,
  computeFlyerScenario,
  defaultFlyerScenario,
  defaultRateForTerm,
  flyerAffordability,
  incomeFromSearch,
  scenarioFromSearch,
  scenarioToSearch,
  type FlyerAffordability,
  type FlyerScenario,
} from '@/lib/lo/flyerPayment';
import { LoPageProvider } from '@/lib/lo/pageContext';
import { loPropertyPageUrl } from '@/lib/lo/publicUrls';
import { qrCodeSvg } from '@/lib/qr/qrCode';
import { withQrSource } from '@/lib/lo/analytics';
import { formatCurrency } from '@/lib/format';
import { RATE_SOURCE, RATES_AS_OF_LABEL } from '@/lib/rates/defaultRates';
import { createDettTheme } from '@/lib/theme/createDettTheme';

const PAGE_BG = '#F6F7F9';
const LINE = '#E3E7EE';
const MUTED = '#5A616C';

const SCREEN_PRINT_CSS = `
@media screen { #flyer-buyer-print { display: none; } }
@media print {
  @page { size: letter; margin: 0; }
  body { background: #fff !important; }
  .flyer-screen { display: none !important; }
}
`;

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

function Avatar({ name, url, size, dark = false }: { name: string; url: string | null; size: number; dark?: boolean }) {
  const sx = { width: size, height: size, borderRadius: '50%', flex: 'none', objectFit: 'cover' as const };
  if (url) return <Box component="img" src={url} alt="" sx={sx} />;
  return (
    <Box
      aria-hidden
      sx={{
        ...sx,
        display: 'grid',
        placeItems: 'center',
        fontWeight: 800,
        fontSize: size * 0.32,
        bgcolor: dark ? '#3B414B' : 'var(--b)',
        color: dark ? '#fff' : 'var(--bo)',
      }}
    >
      {initials(name)}
    </Box>
  );
}

const inputSx = {
  width: '100%',
  height: 44,
  border: '1px solid #CDD2DB',
  borderRadius: '6px',
  px: '12px',
  font: 'inherit',
  fontSize: 15,
  bgcolor: '#fff',
  color: 'text.primary',
  boxSizing: 'border-box',
  '&:focus': { outline: '3px solid var(--bt2)', borderColor: 'var(--b)' },
} as const;

function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <Box sx={{ mt: 1.75 }}>
      <Box component="label" htmlFor={htmlFor} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, fontSize: 13, fontWeight: 600, mb: 0.75 }}>
        <span>{label}</span>
        {hint ? <Box component="span" sx={{ fontWeight: 500, color: MUTED, fontSize: 12 }}>{hint}</Box> : null}
      </Box>
      {children}
    </Box>
  );
}

/** Numeric text input that keeps what the buyer types until it parses. */
function NumberInput({
  id,
  value,
  onChange,
  prefix,
  suffix,
  step,
  label,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  label?: string;
}) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return (
    <Box sx={{ position: 'relative' }}>
      {prefix ? (
        <Box aria-hidden sx={{ position: 'absolute', left: 12, top: 12, color: MUTED, fontSize: 15 }}>
          {prefix}
        </Box>
      ) : null}
      <Box
        component="input"
        id={id}
        aria-label={label}
        inputMode="decimal"
        step={step}
        value={shown}
        onFocus={() => {
          setText(String(value));
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setText(event.target.value);
          const parsed = Number(event.target.value.replace(/[$,%\s]/g, ''));
          if (event.target.value.trim() !== '' && Number.isFinite(parsed)) onChange(parsed);
        }}
        sx={{ ...inputSx, pl: prefix ? '26px' : '12px', pr: suffix ? '30px' : '12px' }}
      />
      {suffix ? (
        <Box aria-hidden sx={{ position: 'absolute', right: 12, top: 12, color: MUTED, fontSize: 15 }}>
          {suffix}
        </Box>
      ) : null}
    </Box>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--bx)' }}>
      {children}
    </Typography>
  );
}

export function FlyerLivePage({
  flyer,
  price,
  profile,
  picks,
  slug,
  pageId,
  sampleUrl = null,
}: {
  flyer: FlyerData;
  price: number;
  profile: PublicLoProfile;
  picks: readonly LoPickInput[];
  slug: string;
  pageId: string;
  /** Address of the public sample flyer. Set only there: the forms then show their result without sending. */
  sampleUrl?: string | null;
}) {
  const sample = sampleUrl !== null;
  const theme = useMemo(
    () => createDettTheme({ primary: profile.primaryColor, background: PAGE_BG, font: 'inherit', radius: 6 }),
    [profile.primaryColor],
  );
  const vars = useMemo(() => brandVars(profile.primaryColor), [profile.primaryColor]);
  const defaults = useMemo(() => defaultFlyerScenario(flyer), [flyer]);
  const callPopup = useCallPopup();
  const emailPopup = useFlyerEmailPopup({ slug, pageId, address: flyer.address, sample });
  const [scenario, setScenario] = useState<FlyerScenario>(defaults);
  const [restored, setRestored] = useState(false);
  /** The visitor changed a number (or opened a link with theirs), so the URL carries them. */
  const [changed, setChanged] = useState(false);
  /** Figures show from the start when FLYER_PAYMENT_FIGURES is on, otherwise after a change. */
  const showFigures = FLYER_PAYMENT_FIGURES || changed;
  /** The buyer's gross yearly income, optional. It only feeds the "does it fit" check. */
  const [income, setIncome] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [qrSvg, setQrSvg] = useState('');
  const [email, setEmail] = useState('');
  const [emailState, setEmailState] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  const result = useMemo(() => computeFlyerScenario(price, scenario, flyer.address), [price, scenario, flyer.address]);
  const affordability = flyerAffordability(result.incomeToQualify, income);
  const shareUrl = `${sampleUrl ?? loPropertyPageUrl(slug, pageId)}?${scenarioToSearch(scenario)}`;

  useEffect(() => {
    const fromLink = scenarioFromSearch(window.location.search, defaults);
    setScenario(fromLink);
    const incomeFromLink = incomeFromSearch(window.location.search);
    setIncome(incomeFromLink);
    if (fromLink !== defaults || incomeFromLink !== null) setChanged(true);
    setRestored(true);
  }, [defaults]);

  useEffect(() => {
    if (!restored || !changed) return;
    const url = new URL(window.location.href);
    const ours = new URLSearchParams(scenarioToSearch(scenario));
    ours.forEach((value, key) => url.searchParams.set(key, value));
    if (income !== null) url.searchParams.set(FLYER_INCOME_PARAM, String(income));
    else url.searchParams.delete(FLYER_INCOME_PARAM);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, [scenario, income, restored, changed]);

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => {
      qrCodeSvg(withQrSource(shareUrl), { margin: 0 }).then(
        (svg) => {
          if (live) setQrSvg(svg);
        },
        () => undefined,
      );
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [shareUrl]);

  const calculatorInputs = useMemo(
    () => ({
      ...flyerCalculatorInputs({
        ...flyer,
        listPrice: price,
        downPaymentPercent: scenario.downPercent,
        annualPropertyTax: scenario.propertyTaxAnnual,
        insuranceAnnual: scenario.insuranceAnnual,
        hoaMonthly: scenario.hoaMonthly,
      }),
      interestRate: scenario.rate,
      loanTerm: scenario.termYears,
      creditScore: scenario.creditScore,
      ...(income !== null ? { annualIncome: income } : {}),
    }),
    [flyer, price, scenario, income],
  );

  /**
   * The calculators below read their inputs from the URL first. Clearing the
   * keys they share with the flyer lets the buyer's new numbers flow into them.
   */
  function changeScenario(update: (current: FlyerScenario) => FlyerScenario) {
    const url = new URL(window.location.href);
    for (const key of Object.keys(calculatorInputs)) url.searchParams.delete(key);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    setScenario(update);
    setChanged(true);
  }

  function changeIncome(value: number) {
    // Same as changeScenario: drop the calculators' own income key so the buyer's flows into them.
    const url = new URL(window.location.href);
    url.searchParams.delete('annualIncome');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    setIncome(Number.isFinite(value) && value > 0 ? Math.round(value) : null);
    setChanged(true);
  }

  function openCalculator() {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('run-your-numbers')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    if (income === null) window.setTimeout(() => document.getElementById('flyer-income')?.focus({ preventScroll: true }), reduceMotion ? 0 : 450);
  }

  function set<K extends keyof FlyerScenario>(key: K, value: FlyerScenario[K]) {
    changeScenario((current) => ({ ...current, [key]: value }));
  }

  async function sendEmail() {
    if (sample) {
      setEmailState({ tone: 'ok', text: `Sample only, so nothing was sent. On a real flyer, these numbers go to ${email}.` });
      return;
    }
    setSending(true);
    setEmailState(null);
    try {
      const response = await fetch(`/api/lo/flyers/${pageId}/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, email, scenario }),
      });
      const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !json?.ok) {
        setEmailState({ tone: 'bad', text: json?.error ?? 'That email did not send. Try again shortly.' });
        return;
      }
      setEmailState({ tone: 'ok', text: `Sent to ${email}. Check your inbox.` });
    } catch {
      setEmailState({ tone: 'bad', text: 'That email did not send. Try again shortly.' });
    } finally {
      setSending(false);
    }
  }

  const photos = flyer.photos;
  const main = photos[Math.min(active, Math.max(0, photos.length - 1))] ?? null;
  const thumbs = photos.filter((_, index) => index !== active).slice(0, 3);
  const extra = Math.max(0, photos.length - 4);
  const parts = [
    { key: 'pi', label: 'Principal & interest', value: result.principalAndInterest, color: FLYER_PART_COLORS.pi },
    { key: 'tax', label: 'Property tax', value: result.propertyTax, color: FLYER_PART_COLORS.tax },
    { key: 'ins', label: 'Insurance', value: result.insurance, color: FLYER_PART_COLORS.ins },
    { key: 'pmi', label: 'PMI', value: result.pmi, color: FLYER_PART_COLORS.pmi },
    { key: 'hoa', label: 'HOA', value: result.hoa, color: FLYER_PART_COLORS.hoa },
  ].filter((part) => part.value > 0);
  const facts = [
    flyer.bedrooms !== null ? { v: flyer.bedrooms === 0 ? 'Studio' : String(flyer.bedrooms), l: 'Beds' } : null,
    flyer.bathrooms !== null ? { v: flyer.bathrooms.toLocaleString('en-US', { maximumFractionDigits: 1 }), l: 'Baths' } : null,
    flyer.squareFootage !== null ? { v: Math.round(flyer.squareFootage).toLocaleString('en-US'), l: 'Sq ft' } : null,
    flyer.yearBuilt !== null ? { v: String(flyer.yearBuilt), l: 'Built' } : null,
  ].filter((fact): fact is { v: string; l: string } => fact !== null);
  const loFirst = profile.fullName.split(/\s+/)[0] ?? profile.fullName;
  const realtor = flyer.realtor;
  const realtorFirst = realtor ? (realtor.name.split(/\s+/)[0] ?? realtor.name) : '';
  const realtorPhoneHref = phoneTelHref(realtor?.phone);
  const realtorMailto = emailMailtoHref(realtor?.email);
  const realtorEmailHref = realtorMailto ? `${realtorMailto}?subject=${encodeURIComponent(`Question about ${flyer.address}`)}` : null;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const loCall =
    profile.phoneHref && profile.phone
      ? { name: profile.fullName, phone: profile.phone, telHref: profile.phoneHref, sample, request: { slug, pageId, to: 'lo' as const, topic: flyer.address } }
      : null;
  const realtorCall =
    realtor?.phone && realtorPhoneHref
      ? {
          name: realtor.name,
          phone: realtor.phone,
          telHref: realtorPhoneHref,
          sample,
          // Call-back requests go by email, so an agent without one gets the number and QR code only.
          request: realtorMailto ? { slug, pageId, to: 'realtor' as const, topic: flyer.address } : null,
        }
      : null;
  const card = { bgcolor: '#fff', border: `1px solid ${LINE}`, borderRadius: '12px', p: { xs: 2, md: 2.5 }, boxShadow: '0 1px 3px rgba(11,13,18,.06)' };

  return (
    <LoPageProvider profile={profile} slug={slug} sharedInputs={calculatorInputs} pageOwnsStickyBar>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <GlobalStyles styles={SCREEN_PRINT_CSS} />
        {callPopup.dialog}
        {emailPopup.dialog}
        {/* Room under the footer on phones so the fixed bar never hides the last lines. */}
        <Box className="flyer-screen" style={vars} sx={{ minHeight: '100vh', bgcolor: PAGE_BG, color: 'text.primary', pb: { xs: '96px', sm: 0 } }}>
          <Box component="header" sx={{ bgcolor: '#fff', borderBottom: `1px solid ${LINE}` }}>
            {/* One line on desktop: the long company and brokerage names shorten with "…" so the
                Call / Email buttons stay on the right instead of dropping to a second row. */}
            <Box sx={{ maxWidth: 1160, mx: 'auto', px: { xs: 2, md: 3 }, minHeight: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: { xs: 'wrap', md: 'nowrap' }, py: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: { xs: 'wrap', md: 'nowrap' }, fontSize: 14, minWidth: 0, flex: '1 1 auto' }}>
                {profile.logoUrl ? (
                  <Box component="img" src={profile.logoUrl} alt={profile.companyLine} sx={{ height: 32, maxWidth: 140, objectFit: 'contain', flex: 'none' }} />
                ) : null}
                {profile.photoUrl || !profile.logoUrl ? <Avatar name={profile.fullName} url={profile.photoUrl} size={36} /> : null}
                <Box component="b" sx={{ whiteSpace: 'nowrap', flex: 'none' }}>{profile.fullName}</Box>
                <Box component="span" title={profile.companyLine} sx={{ color: MUTED, display: { xs: 'none', sm: 'inline' }, ...shrinkText }}>
                  {profile.companyLine}
                </Box>
                {flyer.realtor ? (
                  <>
                    <Box component="span" sx={{ color: MUTED, mx: 0.5, flex: 'none' }}>+</Box>
                    <Avatar name={flyer.realtor.name} url={flyer.realtor.photoUrl} size={36} dark />
                    <Box component="b" sx={{ whiteSpace: 'nowrap', flex: 'none' }}>{flyer.realtor.name}</Box>
                    {flyer.realtor.brokerage ? (
                      <Box component="span" title={flyer.realtor.brokerage} sx={{ color: MUTED, display: { xs: 'none', md: 'inline' }, ...shrinkText }}>
                        {flyer.realtor.brokerage}
                      </Box>
                    ) : null}
                  </>
                ) : null}
              </Box>
              <Box sx={{ display: 'flex', gap: 1, flex: 'none' }}>
                {profile.phoneHref ? (
                  <Box component="a" href={profile.phoneHref} onClick={loCall ? callPopup.onCall(loCall) : undefined} sx={{ ...btn(false) }}>
                    Call {loFirst}
                  </Box>
                ) : null}
                {profile.emailHref ? (
                  <Box
                    component="a"
                    href={profile.emailHref}
                    onClick={emailPopup.onEmail({ to: 'lo', name: profile.fullName, mailto: profile.emailHref })}
                    sx={{ ...btn(true) }}
                  >
                    Email {loFirst}
                  </Box>
                ) : null}
              </Box>
            </Box>
          </Box>

          <Box component="main" sx={{ maxWidth: 1160, mx: 'auto', px: { xs: 2, md: 3 }, pb: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.55fr 1fr' }, gap: { xs: 2.5, md: 3.5 }, pt: { xs: 2.5, md: 3.5 } }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: thumbs.length ? { xs: '1fr', sm: '1fr 150px' } : '1fr', gap: '6px', height: { xs: 'auto', sm: 400 } }}>
                <Box sx={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', bgcolor: '#3D4148', minHeight: { xs: 240, sm: 0 } }}>
                  {main ? (
                    <Box
                      component="button"
                      type="button"
                      aria-label={`View all ${photos.length} photos`}
                      onClick={() => setGalleryIndex(Math.min(active, photos.length - 1))}
                      sx={{ p: 0, border: 0, width: '100%', height: '100%', display: 'block', cursor: photos.length > 1 ? 'zoom-in' : 'default', bgcolor: 'transparent' }}
                    >
                      <Box component="img" src={main} alt={`Photo of ${flyer.address}`} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </Box>
                  ) : null}
                  <Box sx={{ position: 'absolute', top: 14, left: 14, bgcolor: '#fff', color: 'var(--bx)', fontWeight: 800, fontSize: 11, letterSpacing: '0.14em', px: 1.25, py: 0.75, borderRadius: '3px' }}>
                    {flyerSaleLabel(flyer)}
                  </Box>
                </Box>
                {thumbs.length ? (
                  <Box sx={{ display: { xs: 'flex', sm: 'grid' }, gridTemplateRows: 'repeat(3, 1fr)', gap: '6px' }}>
                    {thumbs.map((photo, index) => {
                      const realIndex = photos.indexOf(photo);
                      const more = index === 2 && extra > 0;
                      return (
                        <Box
                          key={photo}
                          component="button"
                          type="button"
                          aria-label={more ? `View all ${photos.length} photos` : `Show photo ${realIndex + 1}`}
                          onClick={() => (more ? setGalleryIndex(realIndex) : setActive(realIndex))}
                          sx={{ position: 'relative', p: 0, border: 0, borderRadius: '10px', overflow: 'hidden', cursor: 'pointer', flex: 1, minHeight: { xs: 70, sm: 0 }, bgcolor: '#9AA3AE' }}
                        >
                          <Box component="img" src={photo} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          {more ? (
                            <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(11,13,18,.45)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
                              +{extra} {extra === 1 ? 'photo' : 'photos'}
                            </Box>
                          ) : null}
                        </Box>
                      );
                    })}
                  </Box>
                ) : null}
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography component="p" sx={{ fontSize: { xs: 36, md: 44 }, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1, m: 0 }}>
                  {money(price)}
                </Typography>
                {/* The address is the page's heading for search engines; the price stays the biggest type. */}
                <Typography component="h1" sx={{ fontSize: 18, fontWeight: 600, mt: 1, mb: 0 }}>
                  {flyer.address}
                </Typography>
                {flyer.mlsNumber ? <Typography sx={{ fontSize: 13, color: MUTED, mt: 0.5 }}>MLS # {flyer.mlsNumber}</Typography> : null}
                {facts.length ? (
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${facts.length}, 1fr)`, gap: 1, mt: 2.25 }}>
                    {facts.map((fact) => (
                      <Box key={fact.l} sx={{ bgcolor: '#fff', border: `1px solid ${LINE}`, borderRadius: '8px', py: 1.25, textAlign: 'center' }}>
                        <Box sx={{ fontSize: 20, fontWeight: 800 }}>{fact.v}</Box>
                        <Box sx={{ fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{fact.l}</Box>
                      </Box>
                    ))}
                  </Box>
                ) : null}
                {flyer.headline ? <Typography sx={{ mt: 2, color: '#2A2F38', lineHeight: 1.5 }}>{flyer.headline}</Typography> : null}
                <Box
                  component="a"
                  href="#run-your-numbers"
                  sx={{ mt: 2.25, bgcolor: 'var(--bi)', color: '#fff', borderRadius: '10px', px: 2.25, py: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, textDecoration: 'none' }}
                >
                  <Box sx={{ fontSize: 18, fontWeight: 800 }}>What would this home cost you each month?</Box>
                  <Box sx={{ fontSize: 13, opacity: 0.85, textAlign: 'right', whiteSpace: 'nowrap' }}>Enter your numbers ↓</Box>
                </Box>
                {realtor && (realtorPhoneHref || realtorEmailHref) ? (
                  <Box sx={{ ...card, mt: 1.5, p: { xs: 1.75, md: 2 }, display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Avatar name={realtor.name} url={realtor.photoUrl} size={44} dark />
                    <Box sx={{ flex: '1 1 160px', minWidth: 0 }}>
                      <Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: MUTED }}>Want to see this home?</Box>
                      <Box sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>
                        Contact {realtor.name}
                        {realtor.brokerage ? <Box component="span" sx={{ color: MUTED, fontWeight: 500 }}>, {realtor.brokerage}</Box> : null}
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {realtorPhoneHref ? (
                        <Box component="a" href={realtorPhoneHref} onClick={realtorCall ? callPopup.onCall(realtorCall) : undefined} sx={{ ...btn(false), py: 1 }}>
                          Call {realtorFirst}
                        </Box>
                      ) : null}
                      {realtorEmailHref ? (
                        <Box
                          component="a"
                          href={realtorEmailHref}
                          onClick={realtor && realtorMailto ? emailPopup.onEmail({ to: 'realtor', name: realtor.name, mailto: realtorMailto }) : undefined}
                          sx={{ ...btn(false), py: 1 }}
                        >
                          Email {realtorFirst}
                        </Box>
                      ) : null}
                    </Box>
                  </Box>
                ) : null}
              </Box>
            </Box>

            <Box id="run-your-numbers" sx={{ scrollMarginTop: 16 }}>
              <Typography component="h2" sx={{ fontSize: { xs: 22, md: 26 }, fontWeight: 800, letterSpacing: '-0.01em', mt: { xs: 4, md: 5 } }}>
                Run your numbers on this home
              </Typography>
              <Typography sx={{ color: MUTED, mt: 0.5, mb: 2.25 }}>
                The price is set by the listing. Add your income to see if this home fits, and change any other number to update your estimate.
              </Typography>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '380px 1fr' }, gap: 2.5, alignItems: 'start' }}>
              <Box sx={card}>
                <Box sx={{ mt: -1.75 }} />
                <Field label="Your yearly income" hint="Optional, before taxes" htmlFor="flyer-income">
                  <IncomeInput value={income} onChange={changeIncome} />
                </Field>
                <Field label="Purchase price">
                  <Box sx={{ ...inputSx, bgcolor: '#F3F5F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>{money(price)}</span>
                    <Box component="span" sx={{ fontSize: 12, color: MUTED }}>Listing price</Box>
                  </Box>
                </Field>
                <Field label="Down payment" hint={`${scenario.downPercent}% · ${money(result.downPayment)}`} htmlFor="flyer-down-dollars">
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <NumberInput
                      id="flyer-down-dollars"
                      prefix="$"
                      value={result.downPayment}
                      onChange={(dollars) => set('downPercent', price > 0 ? Math.round((dollars / price) * 10000) / 100 : 0)}
                    />
                    <NumberInput id="flyer-down-percent" label="Down payment percent" suffix="%" value={scenario.downPercent} onChange={(value) => set('downPercent', value)} />
                  </Box>
                  <Box
                    component="input"
                    type="range"
                    min={0}
                    max={50}
                    step={0.5}
                    aria-label="Down payment percent slider"
                    value={Math.min(50, scenario.downPercent)}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => set('downPercent', Number(event.target.value))}
                    sx={{ width: '100%', mt: 1.5, accentColor: 'var(--b)' }}
                  />
                </Field>
                <Field label="Interest rate" hint={`Today's average ${defaultRateForTerm(scenario.termYears)}%`} htmlFor="flyer-rate">
                  <NumberInput id="flyer-rate" suffix="%" step={0.125} value={scenario.rate} onChange={(value) => set('rate', value)} />
                </Field>
                <Field label="Loan term">
                  <Box role="radiogroup" aria-label="Loan term" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', border: '1px solid #CDD2DB', borderRadius: '6px', overflow: 'hidden' }}>
                    {FLYER_TERMS.map((term) => {
                      const on = scenario.termYears === term;
                      return (
                        <Box
                          key={term}
                          component="button"
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => changeScenario((current) => ({ ...current, termYears: term, rate: defaultRateForTerm(term) }))}
                          sx={{ border: 0, borderRight: term === 15 ? 0 : '1px solid #CDD2DB', py: 1.25, font: 'inherit', fontWeight: 600, cursor: 'pointer', bgcolor: on ? 'var(--b)' : '#fff', color: on ? 'var(--bo)' : 'text.primary' }}
                        >
                          {term} yr
                        </Box>
                      );
                    })}
                  </Box>
                </Field>
                <Field label="Credit score" htmlFor="flyer-score">
                  <Box
                    component="select"
                    id="flyer-score"
                    value={FLYER_CREDIT_SCORES.find((band) => scenario.creditScore >= band.value)?.value ?? 620}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => set('creditScore', Number(event.target.value))}
                    sx={inputSx}
                  >
                    {FLYER_CREDIT_SCORES.map((band) => (
                      <option key={band.value} value={band.value}>
                        {band.label}
                      </option>
                    ))}
                  </Box>
                </Field>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                  <Field label="Property tax / yr" htmlFor="flyer-tax">
                    <NumberInput id="flyer-tax" prefix="$" value={scenario.propertyTaxAnnual} onChange={(value) => set('propertyTaxAnnual', value)} />
                  </Field>
                  <Field label="Insurance / yr" htmlFor="flyer-ins">
                    <NumberInput id="flyer-ins" prefix="$" value={scenario.insuranceAnnual} onChange={(value) => set('insuranceAnnual', value)} />
                  </Field>
                </Box>
                <Field label="HOA / mo" hint={flyer.hoaMonthly !== null ? 'From the listing' : undefined} htmlFor="flyer-hoa">
                  <NumberInput id="flyer-hoa" prefix="$" value={scenario.hoaMonthly} onChange={(value) => set('hoaMonthly', value)} />
                </Field>
                <Box
                  component="button"
                  type="button"
                  onClick={() => {
                    changeScenario(() => defaults);
                    setIncome(null);
                    setChanged(false);
                  }}
                  sx={{ mt: 2, p: 0, border: 0, bgcolor: 'transparent', color: 'var(--bx)', font: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  Reset to sample numbers
                </Box>
              </Box>

              <Box sx={card} aria-live="polite">
                <LoIllustrationLabel profile={profile} calculatorSlug={null} />
                <AffordabilityNote affordability={affordability} downPercent={scenario.downPercent} />
                {showFigures ? (
                  <Box data-flyer-figures="">
                    <SectionLabel>Estimated monthly cost</SectionLabel>
                    <Box sx={{ fontSize: { xs: 42, md: 52 }, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1, mt: 1 }}>
                      {money(result.monthlyTotal)}{' '}
                      <Box component="small" sx={{ fontSize: 18, color: MUTED, fontWeight: 600 }}>/ mo</Box>
                    </Box>
                    <Box data-flyer-apr="" sx={{ fontSize: 14, color: MUTED, mt: 1 }}>
                      {scenario.rate}% rate · {aprText(result.apr)} APR (estimated) · {scenario.termYears}-year fixed, {scenario.termYears * 12} monthly payments · {scenario.downPercent}% down
                    </Box>
                    <Box sx={{ display: 'flex', height: 14, borderRadius: '7px', overflow: 'hidden', my: 2, bgcolor: '#EEF1F5' }}>
                      {parts.map((part) => (
                        <Box key={part.key} sx={{ width: `${(part.value / result.monthlyTotal) * 100}%`, bgcolor: part.color, transition: 'width .2s' }} />
                      ))}
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', sm: '1fr auto 1fr auto' }, columnGap: 3.5, rowGap: 0.75, fontSize: 14 }}>
                      {parts.map((part) => [
                        <Box key={`${part.key}-l`} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box component="i" sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: part.color, flex: 'none' }} />
                          {part.label}
                        </Box>,
                        <Box key={`${part.key}-v`} sx={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {money(part.value)}
                        </Box>,
                      ])}
                    </Box>

                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.25, mt: 2.25 }}>
                      {[
                        { label: 'Cash to close', value: money(result.cashToClose) },
                        { label: 'Loan amount', value: money(result.loanAmount) },
                        { label: 'Income to qualify', value: `~${money(Math.round(result.incomeToQualify / 1000) * 1000)}/yr` },
                      ].map((tile) => (
                        <Box key={tile.label} sx={{ bgcolor: PAGE_BG, borderRadius: '8px', p: 1.5 }}>
                          <Box sx={{ fontSize: 12, color: MUTED }}>{tile.label}</Box>
                          <Box sx={{ fontSize: 20, fontWeight: 800, mt: 0.25 }}>{tile.value}</Box>
                        </Box>
                      ))}
                    </Box>

                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5, mt: 2.5 }}>
                      <Box>
                        <SectionLabel>Down payment options</SectionLabel>
                        <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, fontVariantNumeric: 'tabular-nums', mt: 0.5 }}>
                          <thead>
                            <tr>
                              {['Down', 'Cash down', 'Monthly'].map((head, index) => (
                                <Box component="th" key={head} sx={{ textAlign: index ? 'right' : 'left', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTED, py: 1 }}>
                                  {head}
                                </Box>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {result.downOptions.map((option) => {
                              const on = option.percent === scenario.downPercent;
                              return (
                                <Box
                                  component="tr"
                                  key={option.percent}
                                  onClick={() => set('downPercent', option.percent)}
                                  sx={{ cursor: 'pointer', '& td': { borderTop: `1px solid ${LINE}`, py: 1, fontWeight: on ? 800 : 400, color: on ? 'var(--bx)' : 'inherit' } }}
                                >
                                  <td>
                                    <Box
                                      component="button"
                                      type="button"
                                      aria-pressed={on}
                                      aria-label={`Use ${option.percent}% down`}
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        set('downPercent', option.percent);
                                      }}
                                      sx={{ border: 0, p: 0, bgcolor: 'transparent', font: 'inherit', color: 'inherit', fontWeight: 'inherit', cursor: 'pointer', textDecoration: on ? 'none' : 'underline', textUnderlineOffset: '3px' }}
                                    >
                                      {option.percent}%
                                    </Box>
                                  </td>
                                  <Box component="td" sx={{ textAlign: 'right' }}>{money(option.downPayment)}</Box>
                                  <Box component="td" sx={{ textAlign: 'right' }}>{money(option.monthlyTotal)}</Box>
                                </Box>
                              );
                            })}
                          </tbody>
                        </Box>
                      </Box>
                      <Box>
                        <SectionLabel>If rates move</SectionLabel>
                        <Box sx={{ display: 'flex', gap: 1, mt: 1.25 }}>
                          {result.rateMoves.map((move) => (
                            <Box
                              key={move.rate}
                              component="button"
                              type="button"
                              onClick={() => set('rate', move.rate)}
                              sx={{ flex: 1, border: 0, font: 'inherit', cursor: 'pointer', textAlign: 'center', borderRadius: '8px', py: 1.25, bgcolor: move.current ? 'var(--b)' : PAGE_BG, color: move.current ? 'var(--bo)' : 'text.primary' }}
                            >
                              <Box sx={{ fontSize: 12, opacity: 0.85 }}>{move.rate}% · {aprText(move.apr)} APR</Box>
                              <Box sx={{ fontSize: 18, fontWeight: 800 }}>{money(move.monthlyTotal)}</Box>
                            </Box>
                          ))}
                        </Box>
                        <Typography sx={{ fontSize: 12, color: MUTED, mt: 1.25 }}>
                          Tap a rate to use it. Starting rates are national averages from {RATE_SOURCE.shortName}, {RATES_AS_OF_LABEL}.
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                ) : (
                  <Box data-flyer-figures-waiting="" sx={{ bgcolor: PAGE_BG, borderRadius: '8px', p: 2.25 }}>
                    <Box sx={{ fontWeight: 800, fontSize: 18 }}>Your estimate appears here</Box>
                    <Typography sx={{ color: MUTED, mt: 0.5, lineHeight: 1.5 }}>
                      Change your down payment, rate, credit score or any other number to see an estimated monthly cost and cash to close for this home.
                    </Typography>
                  </Box>
                )}
                <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'stretch', flexWrap: 'wrap', mt: 2.5, pt: 2.25, borderTop: `1px solid ${LINE}` }}>
                  <Box component="button" type="button" onClick={() => window.print()} sx={{ ...btn(true), border: 0, font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
                    Print my flyer
                  </Box>
                  <Box
                    component="form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (emailValid && !sending) void sendEmail();
                    }}
                    sx={{ display: 'flex', flex: '1 1 300px', minWidth: 0 }}
                  >
                    <Box
                      component="input"
                      type="email"
                      aria-label="Your email"
                      placeholder="you@email.com"
                      value={email}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)}
                      sx={{ ...inputSx, borderRadius: '6px 0 0 6px', flex: 1, minWidth: 0 }}
                    />
                    <Box
                      component="button"
                      type="submit"
                      disabled={!emailValid || sending}
                      sx={{ ...btn(true), borderRadius: '0 6px 6px 0', border: 0, font: 'inherit', fontWeight: 700, cursor: 'pointer', '&:disabled': { opacity: 0.55, cursor: 'default' } }}
                    >
                      {sending ? 'Sending…' : 'Email it to me'}
                    </Box>
                  </Box>
                </Box>
                {emailState ? (
                  <Typography role="status" sx={{ fontSize: 13, mt: 1.25, color: emailState.tone === 'ok' ? '#0A5C33' : '#B3261E' }}>
                    {emailState.text}
                  </Typography>
                ) : null}
                <Typography sx={{ fontSize: 12, color: MUTED, mt: 1.25, lineHeight: 1.45 }}>
                  Print gives you this flyer. The email has your numbers and a link that reopens them. We only use your email to send
                  this. Estimates only, not a loan offer.
                </Typography>
              </Box>
            </Box>

            {picks.length ? (
              <>
                <Typography component="h2" sx={{ fontSize: { xs: 22, md: 26 }, fontWeight: 800, letterSpacing: '-0.01em', mt: { xs: 4, md: 5 } }}>
                  More calculators from {loFirst}
                </Typography>
                <Typography sx={{ color: MUTED, mt: 0.5, mb: 2.25 }}>Each one opens with this home&apos;s price and your numbers filled in.</Typography>
                <LoCalculatorWorkspace picks={picks} />
              </>
            ) : null}

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: flyer.realtor ? '1fr 1fr' : '1fr' }, gap: 2.5, mt: { xs: 4, md: 5 } }}>
              <Box sx={{ ...card, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                <Avatar name={profile.fullName} url={profile.photoUrl} size={72} />
                <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
                  <Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: MUTED }}>Your loan officer</Box>
                  <Box sx={{ fontSize: 19, fontWeight: 800 }}>{profile.fullName}</Box>
                  <Box sx={{ fontSize: 13.5, color: '#3B414B', lineHeight: 1.5 }}>
                    {[profile.title, profile.companyLine].filter(Boolean).join(', ')} · NMLS #{profile.nmlsId}
                    <br />
                    {[profile.phone, profile.email].filter(Boolean).join(' · ')}
                  </Box>
                </Box>
                <ContactActions phoneHref={null} emailHref={null} apply={profile.apply} />
              </Box>
              {flyer.realtor ? (
                <Box sx={{ ...card, display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Avatar name={flyer.realtor.name} url={flyer.realtor.photoUrl} size={72} dark />
                  <Box sx={{ minWidth: 0 }}>
                    <Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: MUTED }}>Listing agent</Box>
                    <Box sx={{ fontSize: 19, fontWeight: 800 }}>{flyer.realtor.name}</Box>
                    <Box sx={{ fontSize: 13.5, color: '#3B414B', lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                      {[flyer.realtor.brokerage, flyer.realtor.license ? `License ${flyer.realtor.license}` : null].filter(Boolean).join(' · ')}
                      <br />
                      {flyer.realtor.phone && realtorPhoneHref ? (
                        <Box component="a" href={realtorPhoneHref} sx={{ color: 'inherit', fontWeight: 600 }}>
                          {flyer.realtor.phone}
                        </Box>
                      ) : null}
                      {flyer.realtor.phone && realtorPhoneHref && realtorEmailHref ? ' · ' : null}
                      {flyer.realtor.email && realtorEmailHref ? (
                        <Box component="a" href={realtorEmailHref} sx={{ color: 'inherit', fontWeight: 600 }}>
                          {flyer.realtor.email}
                        </Box>
                      ) : null}
                    </Box>
                    {flyer.realtor.bio ? <Box sx={{ fontSize: 13, color: '#3B414B', mt: 0.75, lineHeight: 1.5 }}>{flyer.realtor.bio}</Box> : null}
                  </Box>
                </Box>
              ) : null}
            </Box>
            <Typography sx={{ fontSize: 12, color: MUTED, mt: 2.5, lineHeight: 1.5 }}>
              {flyer.photoSource === 'listing' ? 'Listing photos courtesy of the listing brokerage. ' : ''}
              Listing details come from third-party sources and may change. Payment figures are estimates for illustration, not a loan
              offer, pre-approval or commitment to lend.
            </Typography>
          </Box>
          <PhotoGallery
            photos={photos}
            address={flyer.address}
            index={galleryIndex}
            onChange={setGalleryIndex}
            onClose={() => setGalleryIndex(null)}
          />
          <LoComplianceFooter profile={profile} />
          <ShareSheet />
          <FlyerStickyBar affordability={affordability} downPercent={scenario.downPercent} onOpen={openCalculator} />
        </Box>

        <Box id="flyer-buyer-print" style={vars}>
          <FlyerPrintSheet flyer={flyer} profile={profile} scenario={scenario} result={result} qrSvg={qrSvg} mode="buyer" />
        </Box>
      </ThemeProvider>
    </LoPageProvider>
  );
}

function PhotoGallery({
  photos,
  address,
  index,
  onChange,
  onClose,
}: {
  photos: string[];
  address: string;
  index: number | null;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const open = index !== null && photos.length > 0;
  const current = index === null ? 0 : Math.min(Math.max(index, 0), photos.length - 1);
  const count = photos.length;

  useEffect(() => {
    if (!open || count < 2) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') onChange((current + 1) % count);
      if (event.key === 'ArrowLeft') onChange((current - 1 + count) % count);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, current, count, onChange]);

  const navBtn = {
    position: 'absolute' as const,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 48,
    height: 48,
    borderRadius: '50%',
    border: 0,
    bgcolor: 'rgba(255,255,255,.9)',
    color: '#0B0D12',
    fontSize: 26,
    lineHeight: 1,
    cursor: 'pointer',
    display: 'grid',
    placeItems: 'center',
    '&:hover': { bgcolor: '#fff' },
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      aria-label={`Photos of ${address}`}
      PaperProps={{ sx: { bgcolor: 'rgba(11,13,18,.96)', color: '#fff' } }}
    >
      {open ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: { xs: 2, md: 3 }, py: 1.5, gap: 2 }}>
            <Typography sx={{ fontSize: 14, fontWeight: 600, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {current + 1} / {count} · {address}
            </Typography>
            <Box
              component="button"
              type="button"
              aria-label="Close photos"
              onClick={onClose}
              sx={{ border: 0, bgcolor: 'transparent', color: '#fff', fontSize: 28, lineHeight: 1, cursor: 'pointer', p: 0.5 }}
            >
              ×
            </Box>
          </Box>
          <Box sx={{ position: 'relative', flex: 1, minHeight: 0, px: { xs: 1, md: 9 } }}>
            <Box
              component="img"
              src={photos[current]}
              alt={`Photo ${current + 1} of ${count} of ${address}`}
              sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
            {count > 1 ? (
              <>
                <Box component="button" type="button" aria-label="Previous photo" onClick={() => onChange((current - 1 + count) % count)} sx={{ ...navBtn, left: { xs: 8, md: 16 } }}>
                  ‹
                </Box>
                <Box component="button" type="button" aria-label="Next photo" onClick={() => onChange((current + 1) % count)} sx={{ ...navBtn, right: { xs: 8, md: 16 } }}>
                  ›
                </Box>
              </>
            ) : null}
          </Box>
          {count > 1 ? (
            <Box sx={{ display: 'flex', gap: '6px', overflowX: 'auto', px: { xs: 2, md: 3 }, py: 1.5, justifyContent: { md: 'center' } }}>
              {photos.map((photo, i) => (
                <Box
                  key={photo}
                  component="button"
                  type="button"
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === current ? 'true' : undefined}
                  onClick={() => onChange(i)}
                  sx={{
                    flex: '0 0 auto',
                    width: 84,
                    height: 60,
                    p: 0,
                    borderRadius: '6px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: i === current ? '2px solid #fff' : '2px solid transparent',
                    opacity: i === current ? 1 : 0.6,
                    bgcolor: '#3D4148',
                  }}
                >
                  <Box component="img" src={photo} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </Box>
              ))}
            </Box>
          ) : null}
        </Box>
      ) : null}
    </Dialog>
  );
}

/** Yearly income box that may be left empty. */
function IncomeInput({ value, onChange }: { value: number | null; onChange: (value: number) => void }) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value === null ? '' : value.toLocaleString('en-US');
  return (
    <Box sx={{ position: 'relative' }}>
      <Box aria-hidden sx={{ position: 'absolute', left: 12, top: 12, color: MUTED, fontSize: 15 }}>
        $
      </Box>
      <Box
        component="input"
        id="flyer-income"
        inputMode="numeric"
        placeholder="e.g. 150,000"
        value={shown}
        onFocus={() => {
          setText(value === null ? '' : String(value));
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setText(event.target.value);
          const cleaned = event.target.value.replace(/[$,\s]/g, '');
          const parsed = Number(cleaned);
          if (cleaned === '') onChange(0);
          else if (Number.isFinite(parsed)) onChange(parsed);
        }}
        sx={{ ...inputSx, pl: '26px', pr: '40px' }}
      />
      <Box aria-hidden sx={{ position: 'absolute', right: 12, top: 12, color: MUTED, fontSize: 15 }}>
        /yr
      </Box>
    </Box>
  );
}

/** "Does this home fit?" in words, above the cost breakdown. */
function AffordabilityNote({ affordability, downPercent }: { affordability: FlyerAffordability; downPercent: number }) {
  const needed = `${money(affordability.incomeNeeded)}/yr`;
  const tone =
    affordability.kind === 'covers'
      ? { bg: '#E7F5EC', fg: '#0A5C33' }
      : affordability.kind === 'short'
        ? { bg: '#FFF4E5', fg: '#8A4B00' }
        : { bg: PAGE_BG, fg: 'inherit' };
  return (
    <Box data-flyer-affordability={affordability.kind} sx={{ bgcolor: tone.bg, color: tone.fg, borderRadius: '8px', px: 2, py: 1.5, mb: 2.25 }}>
      <Box sx={{ fontWeight: 800, fontSize: 16 }}>
        {affordability.kind === 'covers'
          ? 'Your income fits this home'
          : affordability.kind === 'short'
            ? `About ${money(affordability.gap)}/yr short for this home`
            : `This home takes about ${needed} in income`}
      </Box>
      <Typography sx={{ fontSize: 13, mt: 0.25, color: 'inherit', opacity: 0.9, lineHeight: 1.45 }}>
        {affordability.kind === 'needs'
          ? `With ${downPercent}% down, the housing payment stays near 28% of that income. Enter yours to check.`
          : affordability.kind === 'covers'
            ? `It needs about ${needed} with ${downPercent}% down, so the payment stays near 28% of your income.`
            : `It needs about ${needed} with ${downPercent}% down. A bigger down payment or lower rate brings that down.`}{' '}
        Estimate only, before other debts. Not a pre-approval.
      </Typography>
    </Box>
  );
}

/** Header text that gives way first: one line, cut with "…" when space runs out. */
const shrinkText = { whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flex: '0 1 auto' };

function btn(primary: boolean) {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    px: 2.25,
    borderRadius: '6px',
    fontWeight: 700,
    fontSize: 14,
    textDecoration: 'none',
    whiteSpace: 'nowrap' as const,
    border: '1px solid var(--b)',
    bgcolor: primary ? 'var(--b)' : '#fff',
    color: primary ? 'var(--bo)' : 'var(--bx)',
  };
}
