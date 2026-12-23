'use client';

import { Close } from '@mui/icons-material';
import { Box, Button, Dialog, IconButton, TextField, Typography } from '@mui/material';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { normalizeCallbackPhone } from '@/lib/lo/callRequest';
import {
  FLYER_MESSAGE_MAX,
  defaultFlyerMessage,
  defaultFlyerSubject,
  flyerMessageNotice,
  isFlyerMessageEmail,
  type FlyerMessageTo,
} from '@/lib/lo/flyerMessage';

/**
 * Email buttons on a live flyer open this popup instead of the buyer's mail
 * app: the subject starts with the property address, the buyer writes a
 * message, and Dett emails it to the loan officer or listing agent.
 */

const SAMPLE_NOTICE = 'This is a sample. Nothing you type is sent or saved.';

export interface EmailTarget {
  to: FlyerMessageTo;
  /** Full name, e.g. "Ken Smith". */
  name: string;
  /** mailto: link, kept as a fallback for buyers who prefer their own email app. */
  mailto: string;
}

export function useFlyerEmailPopup({
  slug,
  pageId,
  address,
  sample = false,
}: {
  slug: string;
  pageId: string;
  address: string;
  /** The public sample flyer: the form works but nothing is sent. */
  sample?: boolean;
}) {
  const [target, setTarget] = useState<EmailTarget | null>(null);
  const onEmail = (next: EmailTarget) => (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    setTarget(next);
  };
  const dialog = (
    <Dialog open={target !== null} onClose={() => setTarget(null)} maxWidth="sm" fullWidth aria-labelledby="flyer-email-title">
      {target ? (
        <EmailPopupBody key={`${target.to}:${target.name}`} target={target} slug={slug} pageId={pageId} address={address} sample={sample} onClose={() => setTarget(null)} />
      ) : null}
    </Dialog>
  );
  return { onEmail, dialog };
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function EmailPopupBody({
  target,
  slug,
  pageId,
  address,
  sample,
  onClose,
}: {
  target: EmailTarget;
  slug: string;
  pageId: string;
  address: string;
  sample: boolean;
  onClose: () => void;
}) {
  const first = firstName(target.name);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(() => defaultFlyerSubject(target.to, address));
  const [message, setMessage] = useState(() => defaultFlyerMessage(target.to, address));
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const emailOk = isFlyerMessageEmail(email);
  const phoneOk = phone.trim() === '' || normalizeCallbackPhone(phone) !== null;
  const canSend = name.trim().length > 0 && emailOk && phoneOk && message.trim().length > 0 && state === 'idle';
  const mailtoHref = `${target.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!canSend) return;
    if (sample) {
      setState('sent');
      return;
    }
    setState('sending');
    setError(null);
    try {
      const response = await fetch(`/api/lo/flyers/${encodeURIComponent(pageId)}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, to: target.to, name, email, phone, subject, message }),
      });
      if (response.ok) {
        setState('sent');
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? 'That did not send. Try again shortly.');
    } catch {
      setError('That did not send. Check your connection and try again.');
    }
    setState('idle');
  }

  return (
    <Box sx={{ p: { xs: 2.5, sm: 3 }, position: 'relative' }}>
      <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', top: 8, right: 8 }}>
        <Close />
      </IconButton>
      <Typography id="flyer-email-title" component="h2" sx={{ fontSize: 18, fontWeight: 800, pr: 4 }}>
        Email {target.name}
      </Typography>
      <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 0.5 }}>{address}</Typography>

      {state === 'sent' ? (
        <Box role="status" sx={{ mt: 2.5 }}>
          <Typography sx={{ fontSize: 16, lineHeight: 1.5 }}>
            {sample ? (
              <>
                Sample only, so nothing was sent. On a real flyer, {first} gets this message and replies to <b>{email.trim()}</b>.
              </>
            ) : (
              <>
                Sent. {first} will reply to <b>{email.trim()}</b>.
              </>
            )}
          </Typography>
          <Button onClick={onClose} variant="contained" sx={{ mt: 2.5, height: 44, borderRadius: '6px', fontWeight: 700 }}>
            Done
          </Button>
        </Box>
      ) : (
        <Box component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gap: 1.5, mt: 2 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
            <TextField label="Your name" size="small" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required inputProps={{ maxLength: 80 }} />
            <TextField
              label="Your email"
              size="small"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              inputProps={{ maxLength: 254 }}
              error={email.trim() !== '' && !emailOk}
            />
          </Box>
          <TextField
            label="Your phone (optional)"
            size="small"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            inputProps={{ maxLength: 24 }}
            error={!phoneOk}
            helperText={!phoneOk ? 'Enter a 10-digit US number, or leave it blank.' : undefined}
          />
          <TextField label="Subject" size="small" value={subject} onChange={(e) => setSubject(e.target.value)} inputProps={{ maxLength: 140 }} />
          <TextField
            label="Message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            multiline
            minRows={4}
            maxRows={10}
            required
            inputProps={{ maxLength: FLYER_MESSAGE_MAX }}
          />
          {error ? (
            <Typography role="alert" sx={{ fontSize: 14, color: 'error.main' }}>
              {error}
            </Typography>
          ) : null}
          <Button type="submit" variant="contained" disabled={!canSend} sx={{ height: 44, borderRadius: '6px', fontWeight: 700 }}>
            {state === 'sending' ? 'Sending…' : `Send to ${first}`}
          </Button>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45 }}>
            {sample ? (
              SAMPLE_NOTICE
            ) : (
              <>
                {flyerMessageNotice(target.name)}{' '}
                <Box component="a" href={mailtoHref} sx={{ color: 'inherit' }}>
                  Use your own email app instead
                </Box>
                .
              </>
            )}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
