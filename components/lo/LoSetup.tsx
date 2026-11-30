'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Box, Button, Container, MenuItem, Stack, TextField, Typography } from '@mui/material';
import type { LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { createLoBrowserClient } from '@/lib/supabase/browser';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';

export function LoSetup({ initialProfile }: { initialProfile: LoDraftProfile | null }) {
  const [profile, setProfile] = useState(initialProfile);
  const [slug, setSlug] = useState('');
  const [slugNote, setSlugNote] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? '');
  const [tagline, setTagline] = useState(initialProfile?.tagline ?? '');
  const [phone, setPhone] = useState(initialProfile?.phone ?? '');
  const [email, setEmail] = useState(initialProfile?.email ?? '');
  const [company, setCompany] = useState(initialProfile?.company_legal_name ?? '');
  const [dba, setDba] = useState(initialProfile?.company_dba ?? '');
  const [housing, setHousing] = useState(initialProfile?.equal_housing_variant ?? 'opportunity');

  useEffect(() => {
    if (profile) return;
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
  }, [slug, profile]);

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
        profile?: LoDraftProfile;
        reason?: string;
        suggestions?: string[];
      };
      if (body.ok && body.profile) {
        setProfile(body.profile);
        setEmail(body.profile.email ?? '');
        setSaved('Draft created. Visitors cannot see it yet.');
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

  async function saveDraft(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(null);
    setPending(true);
    try {
      const response = await fetch('/api/lo/draft', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          tagline,
          phone,
          email,
          company_legal_name: company,
          company_dba: dba,
          equal_housing_variant: housing,
        }),
      });
      const body = (await response.json()) as { ok?: boolean; profile?: LoDraftProfile; error?: string };
      if (!response.ok || !body.ok || !body.profile) {
        setError(body.error ?? UNAVAILABLE);
        return;
      }
      setProfile(body.profile);
      setSaved('Draft saved. Visitors still see a not-found page.');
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
            {profile ? 'Your draft' : 'Claim your page'}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {profile
              ? 'Save details for your page. Visitors see a not-found page until it is published. Calculator results are estimates, not a loan offer or a commitment to lend.'
              : 'Choose the address for your calculator page. The page stays a draft.'}
          </Typography>
        </Box>

        {profile ? (
          <Box component="form" onSubmit={saveDraft}>
            <Stack spacing={2}>
              <Typography variant="body2">dett.io/lo/{profile.slug}</Typography>
              <TextField label="Name" value={fullName} onChange={(event) => setFullName(event.target.value)} fullWidth />
              <TextField
                label="Tagline"
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                fullWidth
              />
              <TextField
                label="Company legal name"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                fullWidth
              />
              <TextField label="DBA" value={dba} onChange={(event) => setDba(event.target.value)} fullWidth />
              <TextField label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} fullWidth />
              <TextField
                label="Public email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                fullWidth
              />
              <TextField
                select
                label="Equal housing label"
                value={housing}
                onChange={(event) => setHousing(event.target.value === 'lender' ? 'lender' : 'opportunity')}
                fullWidth
              >
                <MenuItem value="opportunity">Equal Housing Opportunity</MenuItem>
                <MenuItem value="lender">Equal Housing Lender</MenuItem>
              </TextField>
              {saved ? <Typography variant="body2">{saved}</Typography> : null}
              {error ? (
                <Typography color="error" variant="body2" role="alert">
                  {error}
                </Typography>
              ) : null}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                <Button type="submit" variant="contained" disabled={pending}>
                  Save draft
                </Button>
                <Button href={`/lo/${profile.slug}`} variant="outlined">
                  Preview draft
                </Button>
              </Stack>
            </Stack>
          </Box>
        ) : (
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
        )}

        <Button type="button" variant="text" onClick={signOut} sx={{ alignSelf: 'flex-start' }}>
          Sign out
        </Button>
      </Stack>
    </Container>
  );
}
