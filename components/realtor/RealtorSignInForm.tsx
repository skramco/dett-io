'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Box, TextField, Typography } from '@mui/material';
import { EditorCard, FieldLabel, FlowButton, editorColors, editorInputSx } from '@/components/lo/editor/ui';

const UNAVAILABLE = 'Sign-in is not available right now. Try again shortly.';
const CODE_INVALID = 'That code is not valid. Request a new one.';

/** Email, then a 6-digit code. On success the listing insights page opens. */
export function RealtorSignInForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<'email' | 'code'>('email');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function post(url: string, body: object): Promise<{ ok?: boolean; error?: string; retryAfterSeconds?: number } | null> {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const parsed = (await response.json()) as { ok?: boolean; error?: string; retryAfterSeconds?: number };
      return response.ok ? parsed : { ok: false, error: parsed.error };
    } catch {
      return null;
    }
  }

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    setPending(true);
    const body = await post('/api/realtors/auth/code', { email });
    setPending(false);
    if (!body?.ok) {
      setError(body?.error ?? UNAVAILABLE);
      return;
    }
    setPhase('code');
    setSecondsLeft(body.retryAfterSeconds ?? 60);
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const body = await post('/api/realtors/auth/verify', { email, code: code.replace(/\D/g, '') });
    if (!body?.ok) {
      setPending(false);
      setError(body?.error ?? (body ? CODE_INVALID : UNAVAILABLE));
      return;
    }
    window.location.assign('/realtors/listings');
  }

  const digits = code.replace(/\D/g, '').slice(0, 6).padEnd(6, ' ');

  function setDigit(index: number, raw: string) {
    const typed = raw.replace(/\D/g, '');
    if (typed.length > 1) {
      // Pasted the whole code.
      setCode(typed.slice(0, 6));
      digitRefs.current[Math.min(typed.length, 6) - 1]?.focus();
      return;
    }
    const next = digits.split('');
    next[index] = typed;
    setCode(next.join('').replace(/\s/g, ''));
    if (typed && index < 5) digitRefs.current[index + 1]?.focus();
  }

  return (
    <EditorCard>
      <Box component="form" onSubmit={phase === 'email' ? sendCode : verifyCode}>
        <FieldLabel htmlFor="realtor-email">Your email as it appears on your listings</FieldLabel>
        <TextField
          id="realtor-email"
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          fullWidth
          disabled={pending || phase === 'code'}
          sx={{ mb: 2 }}
        />
        {phase === 'code' ? (
          <Box sx={{ mb: 2 }}>
            <FieldLabel>6-digit code</FieldLabel>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {digits.split('').map((digit, index) => (
                <Box
                  component="input"
                  key={index}
                  ref={(node: HTMLInputElement | null) => {
                    digitRefs.current[index] = node;
                  }}
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  aria-label={`Digit ${index + 1} of the 6-digit code`}
                  value={digit.trim()}
                  disabled={pending}
                  onChange={(event) => setDigit(index, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Backspace' && !digits[index]?.trim() && index > 0) digitRefs.current[index - 1]?.focus();
                  }}
                  sx={{ ...editorInputSx, width: 48, height: 56, textAlign: 'center', fontSize: 24, fontWeight: 700, px: 0 }}
                />
              ))}
            </Box>
            <Typography variant="body2" sx={{ color: editorColors.muted, mt: 1.5 }}>
              If this email is on a listing flyer on Dett, a code is on the way. It expires in 10 minutes. No email? Your
              email may not be on a flyer yet.
            </Typography>
          </Box>
        ) : null}
        {error ? (
          <Typography color="error" variant="body2" role="alert">
            {error}
          </Typography>
        ) : null}
        <FlowButton type="submit" disabled={pending} sx={{ mt: 1 }}>
          {phase === 'email' ? 'Email me a code' : 'See my listings'}
        </FlowButton>
        {phase === 'code' ? (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
            <FlowButton kind="text" type="button" disabled={pending || secondsLeft > 0} onClick={() => void sendCode()}>
              {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
            </FlowButton>
            <FlowButton
              kind="text"
              type="button"
              disabled={pending}
              onClick={() => {
                setPhase('email');
                setCode('');
                setError(null);
              }}
            >
              Use a different email
            </FlowButton>
          </Box>
        ) : null}
      </Box>
    </EditorCard>
  );
}
