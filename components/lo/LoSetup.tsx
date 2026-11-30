'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Box, Button, Container, Stack, TextField, Typography } from '@mui/material';
import { createLoBrowserClient } from '@/lib/supabase/browser';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';

export function LoSetup() {
  const [slug, setSlug] = useState('');
  const [slugNote, setSlugNote] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const trimmed = slug.trim().toLowerCase();
    if (!trimmed) {
      setAvailable(false);
      setSuggestions([]);
      setSlugNote(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/lo/slug?slug=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (!response.ok) return;
        const body = (await response.json()) as {
          valid?: boolean;
          available?: boolean;
          suggestions?: string[];
        };
        if (!body.valid) {
          setAvailable(false);
          setSuggestions([]);
          setSlugNote('Use lowercase letters, numbers, and single hyphens.');
          return;
        }
        setAvailable(Boolean(body.available));
        setSuggestions(body.suggestions ?? []);
        setSlugNote(body.available ? 'That address is available.' : 'That address is taken.');
      } catch {
        if (!controller.signal.aborted) setSlugNote(null);
      }
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [slug]);

  async function claim(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch('/api/lo/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        reason?: string;
        suggestions?: string[];
      };
      if (body.ok) {
        window.location.assign('/lo/edit');
        return;
      }
      if (body.reason === 'taken') {
        setSuggestions(body.suggestions ?? []);
        setAvailable(false);
        setSlugNote('That address is taken.');
        return;
      }
      setError(body.reason === 'invalid' ? 'Choose a valid page address.' : UNAVAILABLE);
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    const supabase = createLoBrowserClient();
    if (supabase) await supabase.auth.signOut();
    window.location.assign('/lo/start');
  }

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 6, md: 10 } }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: 32, md: 40 } }}>
            Claim your page
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Choose the address for your calculator page. The page stays a draft until you publish it. Calculator
            results are estimates, not a loan offer or a commitment to lend.
          </Typography>
        </Box>

        <Box component="form" onSubmit={claim}>
          <Stack spacing={2}>
            <TextField
              label="Page address"
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value.toLowerCase());
                setAvailable(false);
              }}
              helperText={slug ? `dett.io/lo/${slug.trim().toLowerCase()}` : 'dett.io/lo/your-name'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              fullWidth
            />
            {slugNote ? <Typography variant="body2">{slugNote}</Typography> : null}
            {suggestions.length > 0 ? (
              <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outlined"
                    onClick={() => {
                      setSlug(suggestion);
                      setAvailable(false);
                    }}
                  >
                    {suggestion}
                  </Button>
                ))}
              </Stack>
            ) : null}
            {error ? (
              <Typography color="error" variant="body2" role="alert">
                {error}
              </Typography>
            ) : null}
            <Button type="submit" variant="contained" disabled={pending || !available}>
              Create draft
            </Button>
          </Stack>
        </Box>

        <Button type="button" variant="text" onClick={signOut} sx={{ alignSelf: 'flex-start' }}>
          Sign out
        </Button>
      </Stack>
    </Container>
  );
}
