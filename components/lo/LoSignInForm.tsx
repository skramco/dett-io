'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Box, Button, Container, Stack, TextField, Typography } from '@mui/material';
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
        body: JSON.stringify({ email, code }),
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

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 6, md: 10 } }}>
      <Stack spacing={2.5} component="section" aria-labelledby="lo-sign-in-title">
        <Box>
          <Typography id="lo-sign-in-title" variant="h1" sx={{ fontSize: { xs: 32, md: 40 } }}>
            Loan officer sign-in
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Use a 6-digit email code or Google. Estimates on your page are not a loan offer or a commitment to lend.
          </Typography>
        </Box>

        <Box component="form" onSubmit={phase === 'email' ? sendCode : verifyCode}>
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              fullWidth
              disabled={pending || phase === 'code'}
            />
            {phase === 'code' ? (
              <TextField
                label="6-digit code"
                name="code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                fullWidth
                autoComplete="one-time-code"
                inputMode="numeric"
                slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 } }}
                disabled={pending}
              />
            ) : null}
            {note ? <Typography variant="body2">{note}</Typography> : null}
            {error ? (
              <Typography color="error" variant="body2" role="alert">
                {error}
              </Typography>
            ) : null}
            <Button type="submit" variant="contained" disabled={pending}>
              {phase === 'email' ? 'Email me a code' : 'Sign in'}
            </Button>
            {phase === 'code' ? (
              <Stack direction="row" spacing={1}>
                <Button type="button" variant="text" disabled={pending || secondsLeft > 0} onClick={() => sendCode()}>
                  {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
                </Button>
                <Button
                  type="button"
                  variant="text"
                  disabled={pending}
                  onClick={() => {
                    setPhase('email');
                    setCode('');
                    setNote(null);
                    setError(null);
                  }}
                >
                  Use a different email
                </Button>
              </Stack>
            ) : null}
          </Stack>
        </Box>

        <Button type="button" variant="outlined" onClick={continueWithGoogle} disabled={pending}>
          Continue with Google
        </Button>
      </Stack>
    </Container>
  );
}
