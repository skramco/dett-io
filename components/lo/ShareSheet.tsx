'use client';

import { GlobalStyles, useTheme } from '@mui/material';
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { formatInputLabel, formatInputValue } from '@/lib/share/calculatorState';
import { useLoShareState } from '@/lib/lo/pageContext';
import {
  SHARE_ILLUSTRATION_LINE,
  leadConsentText,
  leadOptInLabel,
  mailtoShareHref,
  publicShareUrl,
  smsShareHref,
  visitorShareSummary,
  type ShareInputs,
} from '@/lib/lo/share';

const printStyles = {
  '@media print': {
    'body.lo-share-printing *': { visibility: 'hidden' },
    'body.lo-share-printing [data-lo-share-preview], body.lo-share-printing [data-lo-share-preview] *': {
      visibility: 'visible',
    },
    'body.lo-share-printing [data-lo-share-preview]': {
      position: 'absolute',
      left: 0,
      top: 0,
      width: '100%',
    },
  },
};

function inputLines(inputs: ShareInputs | null): { label: string; value: string }[] {
  if (!inputs) return [];
  return Object.entries(inputs)
    .filter((entry): entry is [string, string | number | boolean] =>
      typeof entry[1] === 'string' || typeof entry[1] === 'number' || typeof entry[1] === 'boolean',
    )
    .slice(0, 4)
    .map(([key, value]) => ({ label: formatInputLabel(key), value: formatInputValue(key, value) }));
}

export function ShareSheet() {
  const theme = useTheme();
  const fill = theme.palette.brand?.color ?? theme.palette.primary.main;
  const ink = theme.palette.brand?.on ?? theme.palette.primary.contrastText;
  const { profile, slug, headline, calculatorSlug, inputs, shareOpen, closeShare } = useLoShareState();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const canShare = useSyncExternalStore(
    () => () => {},
    () => typeof navigator.share === 'function',
    () => false,
  );
  const requestKey =
    shareOpen && calculatorSlug && inputs ? `${slug}:${calculatorSlug}:${JSON.stringify(inputs)}` : '';
  const [saved, setSaved] = useState<{ key: string; id: string | null; status: 'ready' | 'error' } | null>(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [optIn, setOptIn] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [leadStatus, setLeadStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  useEffect(() => {
    if (!shareOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeShare?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [shareOpen, closeShare]);

  useEffect(() => {
    if (!requestKey || saved?.key === requestKey) return;
    let cancelled = false;
    const key = requestKey;
    fetch('/api/lo/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, calculatorSlug, inputs }),
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { id?: string } | null;
        if (!response.ok || !payload?.id) throw new Error('save failed');
        return payload.id;
      })
      .then((id) => {
        if (!cancelled) setSaved({ key, id, status: 'ready' });
      })
      .catch(() => {
        if (!cancelled) setSaved({ key, id: null, status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, saved, slug, calculatorSlug, inputs]);

  const linkPending = Boolean(requestKey) && saved?.key !== requestKey;
  const linkId = !linkPending && saved?.status === 'ready' ? saved.id : null;
  const linkFailed = !linkPending && saved?.status === 'error' && saved.key === requestKey;
  const copied = Boolean(linkId) && copiedKey === requestKey;

  if (!profile || !closeShare) return null;

  const company = profile.companyLine || profile.companyLegalName;
  const summary = visitorShareSummary(headline?.label ?? 'Estimate', headline?.value ?? '');
  const url = linkId ? publicShareUrl(slug, linkId) : '';
  const displayUrl = !calculatorSlug || !inputs
    ? 'Waiting for this calculator...'
    : linkId
      ? `dett.io/lo/${slug}/r/${linkId}`
      : linkFailed
        ? 'Link unavailable'
        : 'Saving a link...';
  const lines = inputLines(inputs);

  function close() {
    setOptIn(false);
    setName('');
    setEmail('');
    setPhone('');
    setLeadStatus('idle');
    closeShare?.();
  }

  async function copyLink() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(requestKey);
    } catch {
      setCopiedKey('');
    }
  }

  function printCard() {
    document.body.classList.add('lo-share-printing');
    const done = () => document.body.classList.remove('lo-share-printing');
    window.addEventListener('afterprint', done, { once: true });
    window.print();
  }

  async function more() {
    if (!url || !navigator.share) return;
    try {
      await navigator.share({ title: summary, text: `${summary}. ${SHARE_ILLUSTRATION_LINE}`, url });
    } catch {
      // The visitor dismissed the system share sheet.
    }
  }

  async function sendLead() {
    if (!optIn || !linkId || !name.trim() || !email.trim()) return;
    setLeadStatus('sending');
    try {
      const response = await fetch('/api/lo/result-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          id: linkId,
          consent: true,
          name,
          email,
          phone,
          label: headline?.label ?? '',
          value: headline?.value ?? '',
        }),
      });
      setLeadStatus(response.ok ? 'sent' : 'error');
    } catch {
      setLeadStatus('error');
    }
  }

  const optionCount = canShare ? 4 : 3;

  return (
    <>
      <GlobalStyles styles={printStyles} />
      {shareOpen ? (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11,13,18,.48)',
            zIndex: 1400,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          className="lo-share-scrim"
        >
          <style>{`
            @media (max-width: 599.95px) {
              .lo-share-scrim { align-items: flex-end !important; padding: 0 !important; }
              .lo-share-modal { border-radius: 12px 12px 0 0 !important; max-width: none !important; }
            }
          `}</style>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="lo-share-modal"
            style={{
              background: '#fff',
              borderRadius: '12px',
              width: '100%',
              maxWidth: 480,
              maxHeight: '100%',
              overflow: 'auto',
              boxShadow: '0 30px 80px rgba(11,13,18,.3)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #E6E8EE' }}>
              <h3 id={titleId} style={{ margin: 0, fontSize: 17 }}>Save or share your results</h3>
              <button ref={closeRef} type="button" onClick={close} aria-label="Close" style={iconButton}>
                ×
              </button>
            </div>

            <div data-lo-share-preview="" style={{ margin: '18px 20px 6px', border: '1px solid #E6E8EE', borderRadius: '10px', overflow: 'hidden' }}>
              <div style={{ background: fill, color: ink, padding: '14px 16px' }}>
                <b style={{ display: 'block', fontSize: 14.5 }}>{profile.fullName} · {profile.companyLine || company}</b>
                <small style={{ opacity: 0.9, fontSize: 12 }}>
                  {profile.nmlsId ? `NMLS ID ${profile.nmlsId}` : 'Loan officer'}
                </small>
              </div>
              <div style={{ padding: '12px 16px' }}>
                <div style={{ color: '#5A616C', fontSize: 12 }}>{headline?.label ?? 'Estimate'}</div>
                <div style={{ fontWeight: 800, fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>{headline?.value ?? 'Estimate'}</div>
                {headline?.supporting ? <div style={{ color: '#5A616C', fontSize: 12.5, marginTop: 4 }}>{headline.supporting}</div> : null}
                {lines.map((line) => (
                  <div key={line.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, marginTop: 6 }}>
                    <span style={{ color: '#5A616C' }}>{line.label}</span>
                    <span>{line.value}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 16px', borderTop: '1px solid #E6E8EE', fontSize: 11.5, color: '#5A616C', background: '#F6F7F9' }}>
                <span>{SHARE_ILLUSTRATION_LINE}</span>
                <span>Powered by Dett.io</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, margin: '12px 20px' }}>
              <div style={{ flex: 1, height: 44, border: '1px solid #D6DAE1', borderRadius: '6px', display: 'flex', alignItems: 'center', padding: '0 12px', color: '#5A616C', fontSize: 13, overflow: 'hidden' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayUrl}</span>
              </div>
              <button type="button" onClick={copyLink} disabled={!url} style={{ ...primaryButton, background: fill, color: ink }}>
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </div>
            {linkFailed ? (
              <p style={{ margin: '0 20px 8px', color: '#5A616C', fontSize: 12.5 }}>This link could not be saved. Try again.</p>
            ) : null}

            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${optionCount}, 1fr)`, gap: 8, margin: '4px 20px 14px' }}>
              <a href={url ? mailtoShareHref(url, summary) : undefined} style={optionStyle} aria-disabled={!url}>Email me</a>
              <a href={url ? smsShareHref(url, summary) : undefined} style={optionStyle} aria-disabled={!url}>Text</a>
              <button type="button" onClick={printCard} style={optionStyle}>PDF</button>
              {canShare ? (
                <button type="button" onClick={more} style={optionStyle}>More</button>
              ) : null}
            </div>

            <label style={{ margin: '0 20px 16px', padding: '12px 14px', borderRadius: '10px', background: '#F6F7F9', fontSize: 12.5, color: '#232326', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                checked={optIn}
                onChange={(event) => {
                  setOptIn(event.target.checked);
                  setLeadStatus('idle');
                }}
                style={{ marginTop: 3 }}
              />
              <span>{leadOptInLabel(profile.fullName)}</span>
            </label>

            {optIn ? (
              <div style={{ margin: '0 20px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ margin: 0, fontSize: 12.5, color: '#232326' }}>{leadConsentText(profile.fullName, company)}</p>
                <input aria-label="Your name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" style={fieldStyle} />
                <input aria-label="Your email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email" inputMode="email" style={fieldStyle} />
                <input aria-label="Your phone (optional)" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone, optional" inputMode="tel" style={fieldStyle} />
                <button type="button" onClick={sendLead} disabled={leadStatus === 'sending' || !linkId} style={{ ...primaryButton, width: '100%', height: 46, background: fill, color: ink }}>
                  {leadStatus === 'sending' ? 'Sending...' : `Send to ${profile.fullName}`}
                </button>
                {leadStatus === 'sent' ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: '#232326' }}>
                    Sent. {profile.fullName} may contact you about these estimates. This is not an application.
                  </p>
                ) : null}
                {leadStatus === 'error' ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: '#5A616C' }}>Those details could not be sent. Nothing else was shared.</p>
                ) : null}
              </div>
            ) : null}

            <div style={{ padding: '0 20px 18px' }}>
              <button type="button" onClick={close} style={{ ...ghostButton, width: '100%' }}>Done</button>
              <p style={{ margin: '10px 0 0', fontSize: 11.5, color: '#5A616C', lineHeight: 1.45 }}>
                Your saved link shows your inputs and estimates. It is not an application, pre-approval or loan offer. Dett.io is a d/b/a of Knowe LLC and is not a lender.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

const iconButton: CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: '6px',
  border: '1px solid #E6E8EE',
  background: '#fff',
  cursor: 'pointer',
  fontSize: 18,
  lineHeight: 1,
};

const primaryButton: CSSProperties = {
  height: 44,
  padding: '0 14px',
  borderRadius: '6px',
  border: 0,
  fontWeight: 600,
  cursor: 'pointer',
};

const ghostButton: CSSProperties = {
  height: 46,
  borderRadius: '6px',
  border: '1px solid #E6E8EE',
  background: '#fff',
  fontWeight: 600,
  cursor: 'pointer',
};

const optionStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '12px 6px',
  border: '1px solid #E6E8EE',
  borderRadius: '6px',
  background: '#fff',
  fontSize: 12.5,
  fontWeight: 600,
  color: '#232326',
  textDecoration: 'none',
  cursor: 'pointer',
};

const fieldStyle: CSSProperties = {
  height: 44,
  borderRadius: '6px',
  border: '1px solid #D6DAE1',
  padding: '0 12px',
  font: 'inherit',
  fontSize: 15,
};
