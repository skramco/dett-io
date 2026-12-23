'use client';

import { Close } from '@mui/icons-material';
import { Box, Button, Checkbox, Dialog, FormControlLabel, IconButton, TextField, Typography } from '@mui/material';
import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { callRequestConsentText, displayPhone, normalizeCallbackPhone, type CallRequestTo } from '@/lib/lo/callRequest';
import type { PublicLoProfile } from '@/lib/lo/display';
import { loHasFeature } from '@/lib/lo/tier';
import { qrCodeSvg } from '@/lib/qr/qrCode';

/**
 * Call buttons dial straight away on phones. On a computer a tel: link does
 * nothing useful, so the same button opens this popup instead: the number in
 * large type, a QR code that starts the call from a phone camera, and an
 * optional "Have them call me" form that emails the contact.
 */

export interface CallTarget {
  /** Full name, e.g. "Jane Doe". */
  name: string;
  /** Number as stored. */
  phone: string;
  /** tel: link for the QR code. */
  telHref: string;
  /** Where a call-back request goes. Null shows the number and QR code only. */
  request: { slug: string; pageId: string | null; to: CallRequestTo; topic: string | null } | null;
  /** The public sample flyer: a made-up number, and the form works but nothing is sent. */
  sample?: boolean;
}

/** A mouse or trackpad is the main pointer: treat the device as a computer. */
function isComputer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function useCallPopup() {
  const [target, setTarget] = useState<CallTarget | null>(null);
  /** onClick for a Call link. Phones follow the tel: link; computers open the popup. */
  const onCall = (next: CallTarget, track?: () => void) => (event: MouseEvent<HTMLElement>) => {
    track?.();
    if (!isComputer()) return;
    event.preventDefault();
    setTarget(next);
  };
  const dialog = <CallPopup target={target} onClose={() => setTarget(null)} />;
  return { onCall, dialog };
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function CallPopup({ target, onClose }: { target: CallTarget | null; onClose: () => void }) {
  return (
    <Dialog open={target !== null} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="call-popup-title">
      {/* Keyed so each opening starts with an empty form. */}
      {target ? <CallPopupBody key={`${target.name}:${target.phone}`} target={target} onClose={onClose} /> : null}
    </Dialog>
  );
}

function CallPopupBody({ target, onClose }: { target: CallTarget; onClose: () => void }) {
  const first = firstName(target.name);
  const [qr, setQr] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    qrCodeSvg(target.telHref, { margin: 2 })
      .then((svg) => {
        if (live) setQr(svg);
      })
      .catch(() => {
        if (live) setQr(null);
      });
    return () => {
      live = false;
    };
  }, [target.telHref]);

  const phoneOk = normalizeCallbackPhone(phone) !== null;
  const canSend = name.trim().length > 0 && phoneOk && consent && state === 'idle';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!target.request || !canSend) return;
    if (target.sample) {
      setState('sent');
      return;
    }
    setState('sending');
    setError(null);
    try {
      const response = await fetch('/api/lo/call-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: target.request.slug,
          pageId: target.request.pageId,
          to: target.request.to,
          name,
          phone,
          consent: true,
        }),
      });
      if (response.ok) {
        setState('sent');
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? 'That did not send. Try again, or dial the number.');
    } catch {
      setError('That did not send. Check your connection and try again.');
    }
    setState('idle');
  }

  return (
    <Box sx={{ p: 3, position: 'relative' }}>
      <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', top: 8, right: 8 }}>
        <Close />
      </IconButton>
      <Typography id="call-popup-title" component="h2" sx={{ fontSize: 18, fontWeight: 800, pr: 4 }}>
        Call {target.name}
      </Typography>
      <Box
        component="a"
        href={target.telHref}
        sx={{ display: 'block', fontSize: 34, fontWeight: 800, letterSpacing: '0.01em', color: 'text.primary', textDecoration: 'none', mt: 1 }}
      >
        {displayPhone(target.phone)}
      </Box>

      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 2 }}>
        <Box
          aria-label={`QR code to call ${target.name}`}
          role="img"
          sx={{ width: 132, height: 132, flex: 'none', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 0.5, bgcolor: '#fff', '& svg': { width: '100%', height: '100%', display: 'block' } }}
          // The SVG comes from the qrcode library and encodes only the tel: link.
          dangerouslySetInnerHTML={qr ? { __html: qr } : undefined}
        />
        <Typography sx={{ fontSize: 14, color: 'text.secondary', lineHeight: 1.5 }}>
          Point your phone&apos;s camera at the code and tap the link to start the call.
          {target.sample ? ' This is a sample with a made-up number, so the call will not connect.' : null}
        </Typography>
      </Box>

      {target.request ? (
        <Box sx={{ mt: 3, pt: 2.5, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography component="h3" sx={{ fontSize: 16, fontWeight: 800 }}>
            Or have {first} call you
          </Typography>
          {state === 'sent' ? (
            <Typography role="status" sx={{ mt: 1.25, fontSize: 15, lineHeight: 1.5 }}>
              {target.sample ? (
                <>
                  Sample only, so nothing was sent. On a real flyer, {first} is asked to call <b>{displayPhone(phone)}</b>.
                </>
              ) : (
                <>
                  Sent. {first} will call you at <b>{displayPhone(phone)}</b>. Please answer when an unknown number calls.
                </>
              )}
            </Typography>
          ) : (
            <Box component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gap: 1.5, mt: 1.5 }}>
              <TextField label="Your name" size="small" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required inputProps={{ maxLength: 80 }} />
              <TextField
                label="Your phone"
                size="small"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                required
                inputProps={{ maxLength: 24 }}
                error={phone.trim() !== '' && !phoneOk}
                helperText={phone.trim() !== '' && !phoneOk ? 'Enter a 10-digit US number.' : ' '}
              />
              <FormControlLabel
                sx={{ alignItems: 'flex-start', mx: 0, mt: -1 }}
                control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} sx={{ p: 0, mr: 1 }} />}
                label={
                  <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.45 }}>
                    {callRequestConsentText(target.name, target.request.topic)}
                  </Typography>
                }
              />
              {error ? (
                <Typography role="alert" sx={{ fontSize: 14, color: 'error.main' }}>
                  {error}
                </Typography>
              ) : null}
              <Button type="submit" variant="contained" disabled={!canSend} sx={{ height: 44, borderRadius: '6px', fontWeight: 700 }}>
                {state === 'sending' ? 'Sending…' : `Have ${first} call me`}
              </Button>
            </Box>
          )}
        </Box>
      ) : null}
    </Box>
  );
}

/**
 * The LO's own Call button on an LO page. Call-back requests are lead delivery,
 * a paid feature, so free pages get the number and QR code only.
 */
export function loCallTarget(profile: PublicLoProfile, slug: string): CallTarget | null {
  if (!profile.phone || !profile.phoneHref) return null;
  const canRequest = Boolean(slug) && Boolean(profile.email) && loHasFeature(profile.plan, 'lead_email');
  return {
    name: profile.fullName,
    phone: profile.phone,
    telHref: profile.phoneHref,
    request: canRequest ? { slug, pageId: null, to: 'lo', topic: null } : null,
  };
}
