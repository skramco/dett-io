'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Container,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { LoCalculatorPicker } from '@/components/lo/LoCalculatorPicker';
import { NmlsVerifyBadge } from '@/components/lo/NmlsVerifyBadge';
import type { LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { nmlsCompanyConsumerAccessUrl, nmlsConsumerAccessUrl } from '@/lib/lo/display';
import {
  applyLicensingLineTemplate,
  canDraftLicensingLines,
  editorFormFromProfile,
  editorFormToBody,
  editorPicksForForm,
  fillEmptyStateDisclosures,
  licenseStateLabel,
  normalizeNmlsId,
  publishFieldsFromEditor,
  selectAllLicenseStates,
  withLicensedStates,
  type LoEditorForm,
} from '@/lib/lo/editor';
import {
  isLoProfileReadyToPublish,
  loProfilePublishChecklist,
  loSubscriptionAllowsPublish,
  type LoCalculatorPick,
} from '@/lib/lo/profile';
import { filterLicenseStates, US_LICENSE_STATE_CODES, US_LICENSE_STATES } from '@/lib/lo/states';
import { BRAND_WHITE, brandColorTokens, parseBrandHex } from '@/lib/theme/contrast';
import { createLoBrowserClient } from '@/lib/supabase/browser';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';

export function LoEditor({
  initialProfile,
  initialPicks,
  checkoutAvailable,
  checkoutNotice,
}: {
  initialProfile: LoDraftProfile;
  initialPicks: LoCalculatorPick[];
  checkoutAvailable: boolean;
  checkoutNotice: 'success' | 'cancel' | null;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [form, setForm] = useState(() => editorFormFromProfile(initialProfile, initialPicks));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const picks = useMemo(() => editorPicksForForm(form), [form]);
  const fields = useMemo(
    () =>
      publishFieldsFromEditor(form, {
        nmls_manually_verified: profile.nmls_manually_verified,
        published: profile.published,
        billing_exempt: profile.billing_exempt,
        subscription_status: profile.subscription_status,
      }),
    [form, profile.nmls_manually_verified, profile.published, profile.billing_exempt, profile.subscription_status],
  );
  const checks = loProfilePublishChecklist(fields, picks);
  const ready = isLoProfileReadyToPublish(fields, picks);
  const subscriptionActive = loSubscriptionAllowsPublish(profile);
  const tokens = brandColorTokens(form.primary_color || null);
  const colorInvalid = form.primary_color.trim() !== '' && parseBrandHex(form.primary_color) === null;
  const textAdjusted = tokens.text.toLowerCase() !== tokens.color.toLowerCase();
  const extraStates = form.licensed_states.filter((code) => !US_LICENSE_STATE_CODES.has(code));
  const knownSelected = useMemo(
    () =>
      form.licensed_states.flatMap((code) => {
        const state = US_LICENSE_STATES.find((item) => item.code === code);
        return state ? [state] : [];
      }),
    [form.licensed_states],
  );
  const draftReady = canDraftLicensingLines(form);
  const individualNmls = normalizeNmlsId(form.individual_nmls_id);
  const companyNmls = normalizeNmlsId(form.company_nmls_id);

  function setField<Key extends keyof LoEditorForm>(key: Key, value: LoEditorForm[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleState(code: string) {
    setForm((current) => {
      const has = current.licensed_states.includes(code);
      const licensed_states = has
        ? current.licensed_states.filter((item) => item !== code)
        : [...current.licensed_states, code];
      return withLicensedStates(current, licensed_states);
    });
  }

  function setKnownStates(selected: readonly { code: string }[]) {
    setForm((current) => {
      const selectedSet = new Set(selected.map((state) => state.code));
      const kept = current.licensed_states.filter((code) => !US_LICENSE_STATE_CODES.has(code) || selectedSet.has(code));
      const added = selected.map((state) => state.code).filter((code) => !kept.includes(code));
      return withLicensedStates(current, [...kept, ...added]);
    });
  }

  function selectAllStates() {
    setForm((current) => withLicensedStates(current, selectAllLicenseStates(current.licensed_states)));
  }

  function clearStates() {
    setForm((current) => withLicensedStates(current, []));
  }

  function fillEmpty() {
    setForm((current) => ({ ...current, state_disclosures: fillEmptyStateDisclosures(current) }));
  }

  function applyTemplateToAll() {
    const confirmed = window.confirm(
      'Replace the licensing line for every selected state with the draft from your name and NMLS fields? This overwrites lines you already wrote. Review each line before you publish. Dett.io does not verify or certify the wording.',
    );
    if (!confirmed) return;
    setForm((current) => ({ ...current, state_disclosures: applyLicensingLineTemplate(current) }));
  }

  function setDisclosure(code: string, value: string) {
    setForm((current) => ({
      ...current,
      state_disclosures: { ...current.state_disclosures, [code]: value },
    }));
  }

  async function saveDraft(): Promise<boolean> {
    setError(null);
    setSaved(null);
    setPending(true);
    try {
      const response = await fetch('/api/lo/draft', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(editorFormToBody(form)),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        profile?: LoDraftProfile;
        picks?: LoCalculatorPick[];
        error?: string;
      };
      if (!response.ok || !body.ok || !body.profile) {
        setError(body.error ?? UNAVAILABLE);
        return false;
      }
      setProfile(body.profile);
      setForm(editorFormFromProfile(body.profile, body.picks ?? picks));
      setSaved(
        body.profile.published
          ? 'Draft saved.'
          : 'Draft saved. Visitors still see a not-found page.',
      );
      return true;
    } catch {
      setError(UNAVAILABLE);
      return false;
    } finally {
      setPending(false);
    }
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    await saveDraft();
  }

  async function setPublished(published: boolean) {
    setError(null);
    setSaved(null);
    if (published) {
      const didSave = await saveDraft();
      if (!didSave) return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/lo/publish', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ published }),
      });
      const body = (await response.json()) as { ok?: boolean; profile?: LoDraftProfile; error?: string };
      if (!response.ok || !body.ok || !body.profile) {
        setError(body.error ?? UNAVAILABLE);
        return;
      }
      setProfile(body.profile);
      setSaved(published ? 'Your page is public.' : 'Your page is private again. Visitors see a not-found page.');
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setPending(false);
    }
  }

  async function startCheckout() {
    setError(null);
    setSaved(null);
    setPending(true);
    try {
      const response = await fetch('/api/stripe/checkout', { method: 'POST' });
      const body = (await response.json()) as { ok?: boolean; url?: string; alreadyActive?: boolean; error?: string };
      if (body.ok && body.url) {
        window.location.assign(body.url);
        return;
      }
      if (body.ok && body.alreadyActive) {
        setSaved('Subscription is active. Publish when the checklist is done.');
        return;
      }
      setError(body.error ?? UNAVAILABLE);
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
    <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
      <Stack spacing={4} component="form" onSubmit={onSave}>
        <Stack spacing={1.5}>
          <Typography variant="h1" sx={{ fontSize: { xs: 32, md: 40 } }}>
            Edit your page
          </Typography>
          <Typography color="text.secondary">
            dett.io/lo/{profile.slug}. Save a draft at any time. Visitors see a not-found page until you publish.
            Calculator results are estimates, not a loan offer or a commitment to lend.
          </Typography>
          <NmlsVerifyBadge verified={profile.nmls_manually_verified} />
          <Typography variant="body2" color="text.secondary">
            {profile.nmls_manually_verified
              ? 'NMLS review is complete. You can publish when the checklist is done.'
              : 'NMLS review is pending. A reviewer checks NMLS Consumer Access, then marks the record verified. You cannot mark it verified yourself.'}
          </Typography>
        </Stack>

        <Stack spacing={1}>
          <Typography variant="subtitle1" component="h2">
            Publish checklist
          </Typography>
          <Stack id="publish-checklist" component="ul" spacing={0.5} sx={{ pl: 2.5, m: 0 }}>
            {checks.map((item) => (
              <Typography key={item.id} component="li" variant="body2">
                {item.met ? 'Done' : 'Needed'}: {item.label}
              </Typography>
            ))}
          </Stack>
          {profile.published && !subscriptionActive ? (
            <Typography variant="body2">
              The subscription is not active, so visitors see a not-found page. Your preview still works.
            </Typography>
          ) : null}
          {profile.published && subscriptionActive && !ready ? (
            <Typography variant="body2">
              The checklist is incomplete. After you save, visitors see a not-found page until it is complete.
            </Typography>
          ) : null}
          {profile.published && ready ? (
            <Typography variant="body2">Your page is public at dett.io/lo/{profile.slug}.</Typography>
          ) : null}
        </Stack>

        <Stack spacing={2}>
          <Typography variant="subtitle1" component="h2">
            Profile
          </Typography>
          <TextField label="Name" value={form.full_name} onChange={(event) => setField('full_name', event.target.value)} fullWidth />
          <TextField label="Tagline" value={form.tagline} onChange={(event) => setField('tagline', event.target.value)} fullWidth />
          <TextField
            label="Photo link"
            value={form.photo_url}
            onChange={(event) => setField('photo_url', event.target.value)}
            helperText="Optional http or https link. Leave blank to show initials."
            fullWidth
          />
          <TextField
            label="Individual NMLS ID"
            value={form.individual_nmls_id}
            onChange={(event) => setField('individual_nmls_id', event.target.value)}
            helperText="Digits only."
            fullWidth
          />
          <TextField
            label="Company legal name"
            value={form.company_legal_name}
            onChange={(event) => setField('company_legal_name', event.target.value)}
            fullWidth
          />
          <TextField
            label="DBA"
            value={form.company_dba}
            onChange={(event) => setField('company_dba', event.target.value)}
            helperText="Leave blank when the company has no DBA."
            fullWidth
          />
          <TextField
            label="Company NMLS ID"
            value={form.company_nmls_id}
            onChange={(event) => setField('company_nmls_id', event.target.value)}
            helperText="Digits only."
            fullWidth
          />
          <TextField
            label="Address"
            value={form.address}
            onChange={(event) => setField('address', event.target.value)}
            multiline
            minRows={2}
            fullWidth
          />
          <TextField label="Phone" value={form.phone} onChange={(event) => setField('phone', event.target.value)} fullWidth />
          <TextField
            label="Public email"
            type="email"
            value={form.email}
            onChange={(event) => setField('email', event.target.value)}
            fullWidth
          />
          <TextField
            label="Application link"
            value={form.preapproval_url}
            onChange={(event) => setField('preapproval_url', event.target.value)}
            helperText="Optional link to your company's application page. It opens in a new tab."
            fullWidth
          />
          <TextField
            select
            label="Equal housing label"
            value={form.equal_housing_variant}
            onChange={(event) => setField('equal_housing_variant', event.target.value === 'lender' ? 'lender' : 'opportunity')}
            fullWidth
          >
            <MenuItem value="opportunity">Equal Housing Opportunity</MenuItem>
            <MenuItem value="lender">Equal Housing Lender</MenuItem>
          </TextField>
        </Stack>

        <Stack spacing={1.5}>
          <Typography variant="subtitle1" component="h2">
            Licensed states
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Choose each state where you are licensed. Search the list or use Select all, then review the licensing line for that state.
          </Typography>
          {individualNmls ? (
            <Link href={nmlsConsumerAccessUrl(individualNmls)} target="_blank" rel="noopener noreferrer">
              Look up on NMLS Consumer Access
            </Link>
          ) : null}
          {companyNmls ? (
            <Link href={nmlsCompanyConsumerAccessUrl(companyNmls)} target="_blank" rel="noopener noreferrer">
              Look up the company on NMLS Consumer Access
            </Link>
          ) : null}
          {individualNmls || companyNmls ? (
            <Typography variant="body2" color="text.secondary">
              The link opens the public NMLS record in a new tab. Use it to review licenses, then edit the lines yourself. This page does not read that site.
            </Typography>
          ) : null}
          <Autocomplete
            multiple
            disableCloseOnSelect
            disableClearable
            options={US_LICENSE_STATES}
            value={knownSelected}
            onChange={(_event, value) => setKnownStates(value)}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.code === value.code}
            filterOptions={(options, state) => {
              const allowed = new Set(filterLicenseStates(state.inputValue).map((item) => item.code));
              return options.filter((option) => allowed.has(option.code));
            }}
            noOptionsText="No matching state"
            renderInput={(params) => <TextField {...params} label="Licensed states" placeholder="Search states" fullWidth />}
          />
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Button type="button" variant="outlined" size="small" onClick={selectAllStates}>
              Select all
            </Button>
            <Button type="button" variant="outlined" size="small" onClick={clearStates} disabled={form.licensed_states.length === 0}>
              Clear
            </Button>
          </Stack>
          {extraStates.length > 0 ? (
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {extraStates.map((code) => (
                <Chip key={code} label={`${code} (saved code)`} size="small" onDelete={() => toggleState(code)} />
              ))}
            </Stack>
          ) : null}
          <Typography variant="body2" color="text.secondary">
            Draft lines are a starting point from the fields you entered. Confirm each line against your licenses before you publish. Dett.io does not verify or certify the wording.
          </Typography>
          {!draftReady ? (
            <Typography variant="body2" color="text.secondary">
              Fill stays off until your name, company legal name, company NMLS ID, and individual NMLS ID are filled in.
            </Typography>
          ) : null}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap flexWrap="wrap">
            <Button
              type="button"
              variant="outlined"
              size="small"
              disabled={!draftReady || form.licensed_states.length === 0}
              onClick={fillEmpty}
            >
              Fill empty from template
            </Button>
            <Button
              type="button"
              variant="outlined"
              size="small"
              disabled={!draftReady || form.licensed_states.length === 0}
              onClick={applyTemplateToAll}
            >
              Apply to all selected states
            </Button>
          </Stack>
          {form.licensed_states.map((code) => (
            <TextField
              key={code}
              size="small"
              label={`${licenseStateLabel(code)} licensing line`}
              value={form.state_disclosures[code] ?? ''}
              onChange={(event) => setDisclosure(code, event.target.value)}
              fullWidth
            />
          ))}
        </Stack>

        <Stack spacing={1.5}>
          <Typography variant="subtitle1" component="h2">
            Brand color
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
            <Box
              component="input"
              type="color"
              aria-label="Brand color picker"
              value={tokens.color}
              onChange={(event) => setField('primary_color', event.target.value)}
              sx={{ width: 56, height: 40, p: 0, border: '1px solid', borderColor: 'divider', bgcolor: 'transparent' }}
            />
            <TextField
              label="Hex color"
              value={form.primary_color}
              onChange={(event) => setField('primary_color', event.target.value)}
              helperText={colorInvalid ? 'Enter a hex color, or leave it blank.' : 'Leave blank to use the default blue.'}
              error={colorInvalid}
              fullWidth
            />
          </Stack>
          <Box sx={{ bgcolor: tokens.color, color: tokens.on, px: 2, py: 1.5, borderRadius: 2 }}>
            <Typography sx={{ color: 'inherit', fontWeight: 700 }}>Button text</Typography>
          </Box>
          <Typography sx={{ color: tokens.text, fontWeight: 700 }}>Colored text on white</Typography>
          <Typography variant="body2" color="text.secondary">
            {tokens.on.toLowerCase() === BRAND_WHITE
              ? 'Text on this color is white.'
              : 'Text on this color is dark ink.'}{' '}
            {textAdjusted ? 'Colored text on white is darkened so it stays readable.' : 'Colored text on white already stays readable.'}
          </Typography>
        </Stack>

        <LoCalculatorPicker slugs={form.calculators} onChange={(calculators) => setField('calculators', calculators)} />

        <Stack spacing={1.5}>
          <Typography variant="subtitle1" component="h2">
            Subscription
          </Typography>
          {checkoutNotice === 'cancel' ? (
            <Typography variant="body2">
              Checkout was canceled. The page stays private until the subscription is active.
            </Typography>
          ) : null}
          {checkoutNotice === 'success' ? (
            <Typography variant="body2">
              Stripe checkout finished. Publish when the subscription is active and the checklist is done.
            </Typography>
          ) : null}
          {profile.billing_exempt ? (
            <Typography variant="body2">This sample page does not need a subscription.</Typography>
          ) : subscriptionActive ? (
            <Typography variant="body2">
              Subscription is active.
              {profile.published
                ? ' Visitors can open the page.'
                : ' Publish when the checklist is done. Visitors see a not-found page until you publish.'}
            </Typography>
          ) : (
            <Typography variant="body2">
              {profile.published
                ? 'The subscription is not active, so visitors see a not-found page. Your preview still works.'
                : 'A subscription is required before visitors can open this page. Payment details are entered on Stripe. You can return here if you leave checkout.'}
            </Typography>
          )}
          {!profile.nmls_manually_verified && !profile.billing_exempt ? (
            <Typography variant="body2">
              Checkout opens after NMLS review is verified. The page stays private until then.
            </Typography>
          ) : null}
          {profile.nmls_manually_verified && !subscriptionActive && checkoutAvailable ? (
            <Button type="button" variant="contained" disabled={pending} onClick={startCheckout}>
              Continue to Stripe
            </Button>
          ) : null}
          {profile.nmls_manually_verified && !subscriptionActive && !checkoutAvailable ? (
            <Typography variant="body2">
              Billing is not available right now. The page stays private until a subscription is active.
            </Typography>
          ) : null}
        </Stack>

        {saved ? <Typography variant="body2">{saved}</Typography> : null}
        {error ? (
          <Typography color="error" variant="body2" role="alert">
            {error}
          </Typography>
        ) : null}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} useFlexGap flexWrap="wrap">
          <Button type="submit" variant="contained" disabled={pending}>
            Save draft
          </Button>
          <Button href={`/lo/${profile.slug}`} target="_blank" rel="noopener noreferrer" variant="outlined">
            Preview draft
          </Button>
          <Button
            type="button"
            variant="contained"
            color="secondary"
            disabled={pending || !ready || profile.published}
            aria-describedby="publish-checklist"
            onClick={() => setPublished(true)}
          >
            Publish
          </Button>
          {profile.published ? (
            <Button type="button" variant="outlined" disabled={pending} onClick={() => setPublished(false)}>
              Unpublish
            </Button>
          ) : null}
        </Stack>

        <Button type="button" variant="text" onClick={signOut} sx={{ alignSelf: 'flex-start' }}>
          Sign out
        </Button>
      </Stack>
    </Container>
  );
}
