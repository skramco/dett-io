'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Box, TextField, Typography } from '@mui/material';
import { LoTopBar } from '@/components/lo/editor/LoTopBar';
import { EditorCard, FieldLabel, FlowButton, LoLegalLine, editorColors, editorInputSx } from '@/components/lo/editor/ui';
import { createLoBrowserClient } from '@/lib/supabase/browser';

/**
 * Google sign-in uses Supabase Auth. The Google client ID and secret stay in
 * Supabase (Authentication, Sign In / Providers, Google). Do not put them in
 * this repo or in Netlify env vars. Setup steps are in the README.
 */

const UNAVAILABLE = 'Sign-in is not available right now. Try again shortly.';
const GOOGLE_ERROR = 'Google sign-in did not finish. Try again.';
const CODE_INVALID = 'That code is not valid. Request a new one.';

export function LoSignInForm({ googleError }: { googleError: boolean }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<'email' | 'code'>('email');
  const [error, setError] = useState<string | null>(googleError ? GOOGLE_ERROR : null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    setNote(null);
    setPending(true);
    try {
      const response = await fetch('/api/lo/auth/email-code', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        delivered?: boolean;
        retryAfterSeconds?: number;
        error?: string;
      };
      if (!response.ok || !body.ok) {
        setError(body.error ?? UNAVAILABLE);
        return;
      }
      setPhase('code');
      setSecondsLeft(body.retryAfterSeconds ?? 60);
      setNote(
        body.delivered
          ? 'If this address can receive mail, a code is on the way. It expires in 10 minutes.'
          : 'You can request another code when the timer ends.',
      );
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch('/api/lo/auth/email-code/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, code: code.replace(/\D/g, '') }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        setError(body.error ?? CODE_INVALID);
        return;
      }
      window.location.assign('/lo/claim');
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setPending(false);
    }
  }

  async function continueWithGoogle() {
    setError(null);
    const supabase = createLoBrowserClient();
    if (!supabase) {
      setError(UNAVAILABLE);
      return;
    }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/lo/auth/callback` },
    });
    if (oauthError) setError(GOOGLE_ERROR);
  }

  const digits = code.replace(/\D/g, '').slice(0, 6).padEnd(6, ' ');
  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);

  function setDigit(index: number, raw: string) {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = digits.split('');
    next[index] = digit;
    setCode(next.join('').replace(/\s/g, ''));
    if (digit && index < 5) digitRefs.current[index + 1]?.focus();
  }

  return (
    <Box component="section" aria-labelledby="lo-sign-in-title" sx={{ minHeight: '100vh', bgcolor: editorColors.bg }}>
      <LoTopBar />
      <Box sx={{ maxWidth: 560, mx: 'auto', px: 2, pt: { xs: 3, sm: 6 } }}>
        <Typography id="lo-sign-in-title" component="h1" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
          Loan officer sign-in
        </Typography>
        <Typography sx={{ color: editorColors.muted, mt: 1, mb: 2.5 }}>
          Use a 6-digit email code or Google. Estimates on your page are not a loan offer or a commitment to lend.
        </Typography>
        <Typography sx={{ fontWeight: 700, mt: -1, mb: 2.5 }}>
          Start free. No credit card needed.
        </Typography>
        <EditorCard>
          <Box component="form" onSubmit={phase === 'email' ? sendCode : verifyCode}>
            <FieldLabel htmlFor="lo-email">Email</FieldLabel>
            <TextField
              id="lo-email"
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
                      value={digit}
                      disabled={pending}
                      onChange={(event) => setDigit(index, event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Backspace' && !digits[index] && index > 0) digitRefs.current[index - 1]?.focus();
                      }}
                      sx={{ ...editorInputSx, width: 52, height: 60, textAlign: 'center', fontSize: 26, fontWeight: 700, px: 0 }}
                    />
                  ))}
                </Box>
              </Box>
            ) : null}
            {note ? <Typography variant="body2">{note}</Typography> : null}
            {error ? (
              <Typography color="error" variant="body2" role="alert">
                {error}
              </Typography>
            ) : null}
            <FlowButton type="submit" disabled={pending} sx={{ mt: 1 }}>
              {phase === 'email' ? 'Email me a code' : 'Sign in'}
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
                    setNote(null);
                    setError(null);
                  }}
                >
                  Use a different email
                </FlowButton>
              </Box>
            ) : null}
          </Box>
        </EditorCard>
        <FlowButton kind="secondary" type="button" onClick={() => void continueWithGoogle()} disabled={pending}>
          Continue with Google
        </FlowButton>
        <LoLegalLine />
      </Box>
    </Box>
  );
}
