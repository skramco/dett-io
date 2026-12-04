'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { LoTopBar } from '@/components/lo/editor/LoTopBar';
import { EditorCard, FieldHelp, FieldLabel, FlowButton, LoLegalLine, editorColors, editorInputSx } from '@/components/lo/editor/ui';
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
        window.location.assign('/lo/dashboard');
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
    <Box sx={{ minHeight: '100vh', bgcolor: editorColors.bg }}>
      <LoTopBar />
      <Box sx={{ maxWidth: 640, mx: 'auto', px: 2, pt: { xs: 3, sm: 6 } }}>
        <Typography component="h1" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
          Claim your page
        </Typography>
        <Typography sx={{ color: editorColors.muted, mt: 1, mb: 2.5 }}>
          Choose the address for your calculator page. The page stays a draft until you publish it. Calculator
          results are estimates, not a loan offer or a commitment to lend.
        </Typography>
        <EditorCard>
          <Box component="form" onSubmit={claim}>
            <FieldLabel htmlFor="lo-slug">Page address</FieldLabel>
            <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #CDD2DB', borderRadius: '6px', bgcolor: '#fff', overflow: 'hidden' }}>
              <Box component="span" sx={{ pl: '14px', color: editorColors.muted, whiteSpace: 'nowrap' }}>
                dett.io/lo/
              </Box>
              <Box
                component="input"
                id="lo-slug"
                value={slug}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                onChange={(event) => {
                  setSlug(event.target.value.toLowerCase());
                  setAvailable(false);
                }}
                sx={{ ...editorInputSx, border: 0, borderRadius: 0, flex: 1 }}
              />
            </Box>
            <FieldHelp>{slug ? `dett.io/lo/${slug.trim().toLowerCase()}` : 'dett.io/lo/your-name'}</FieldHelp>
            {slugNote ? <Typography variant="body2" sx={{ mt: 1 }}>{slugNote}</Typography> : null}
            {suggestions.length > 0 ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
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
              </Box>
            ) : null}
            {error ? (
              <Typography color="error" variant="body2" role="alert" sx={{ mt: 1 }}>
                {error}
              </Typography>
            ) : null}
            <FlowButton type="submit" disabled={pending || !available} sx={{ mt: 2 }}>
              Create draft
            </FlowButton>
          </Box>
        </EditorCard>
        <FlowButton kind="text" type="button" onClick={() => void signOut()}>
          Sign out
        </FlowButton>
        <LoLegalLine />
      </Box>
    </Box>
  );
}
