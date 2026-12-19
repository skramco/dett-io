'use client';

import { getContrastRatio } from '@mui/material/styles';
import { Box, TextField, Typography } from '@mui/material';
import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { LoCalculatorPicker } from '@/components/lo/LoCalculatorPicker';
import { LicensingFields } from '@/components/lo/editor/LicensingFields';
import { applyNmlsPaste, parseNmlsLicensePaste, type NmlsFillSummary, type NmlsPasteKind } from '@/lib/lo/nmlsPaste';
import { LoLivePreview } from '@/components/lo/editor/LoLivePreview';
import { LoTopBar } from '@/components/lo/editor/LoTopBar';
import { QrCodePanel } from '@/components/lo/QrCodePanel';
import { withQrSource } from '@/lib/lo/analytics';
import { FreeCalculatorPicker } from '@/components/lo/editor/FreeCalculatorPicker';
import { PlanStep } from '@/components/lo/editor/PlanStep';
import {
  EditorCard,
  FieldHelp,
  FieldLabel,
  FlowButton,
  LoLegalLine,
  Note,
  editorColors,
  editorInputSx,
} from '@/components/lo/editor/ui';
import {
  COMPANY_APPROVAL_ATTESTATION,
  COMPANY_ATTESTATION_CLEARED_REASON,
  companyAttestationIsCurrent,
  companyLicensingChanged,
  companyLicensingKey,
} from '@/lib/lo/attestation';
import type { LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import type { StateLicenseInfo } from '@/lib/lo/stateFooter';
import { LO_PREVIEW_MESSAGE, type LoPreviewFrameMessage } from '@/lib/lo/previewFrame';
import {
  editorFormFromProfile,
  editorFormToBody,
  editorLicensingSnapshot,
  editorPicksForForm,
  editorPreviewProfile,
  normalizeNmlsId,
  preapprovalLinkState,
  publishFieldsFromEditor,
  setStateLicenseValue,
  toggleTemporaryAuthority,
  withLicensedStates,
  type LoEditorForm,
} from '@/lib/lo/editor';
import {
  BASE_MONTH_DOLLARS,
  SOLO_PLAN_NAME,
  FREE_FLYERS_PER_NMLS,
  PAGE_COST_DOLLARS,
  PROPERTY_PAGE_LIFE_DAYS,
  suggestCalculatorAddon,
  type BillingPeriod,
  type CalculatorAddon,
  type ResolvedLoPlan,
} from '@/lib/lo/editorPlan';
import type { NmlsCheckResult } from '@/lib/lo/nmlsCheck';
import {
  isLoProfileReadyToPublish,
  loNmlsVerified,
  loProfilePublishChecklist,
  loSubscriptionAllowsPublish,
  type LoCalculatorPick,
} from '@/lib/lo/profile';
import { loHasFeature, loPlanTier, UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { loPageUrl } from '@/lib/lo/publicUrls';
import {
  DEFAULT_PREAPPROVAL_LABEL_ID,
  PREAPPROVAL_LABEL_OPTIONS,
  companyShortName,
  parsePreapprovalLabel,
  preapprovalLabelId,
  preapprovalLabelText,
  preapprovalNotice,
} from '@/lib/lo/preapprovalLabel';
import { leadConsentText, leadOptInLabel } from '@/lib/lo/share';
import { US_LICENSE_STATE_CODES, US_LICENSE_STATES } from '@/lib/lo/states';
import { BRAND_INK, BRAND_WHITE, MIN_TEXT_CONTRAST, brandColorTokens, parseBrandHex } from '@/lib/theme/contrast';
import { createLoBrowserClient } from '@/lib/supabase/browser';

const UNAVAILABLE = 'That request did not finish. Try again shortly.';
const SWATCHES = [
  ['Teal', '#0F7C80'],
  ['Plum', '#7A3E8E'],
  ['Navy', '#1F3A68'],
  ['Forest', '#2E6B3F'],
  ['Coral', '#E4572E'],
  ['Gold', '#F2B705'],
] as const;

export const EDITOR_STEPS = [
  { id: 'profile', label: 'Profile', hint: 'Name, photo, licensing' },
  { id: 'branding', label: 'Branding', hint: 'One brand color' },
  { id: 'calculators', label: 'Calculators', hint: 'Tabs borrowers see' },
  { id: 'leads', label: 'Lead settings', hint: 'Apply link and email' },
  { id: 'plan', label: 'Plan', hint: `Free or ${SOLO_PLAN_NAME}, add-ons` },
  { id: 'preview', label: 'Preview & publish', hint: 'Borrower view' },
] as const;

export type EditorStep = (typeof EDITOR_STEPS)[number]['id'];

const PROFILE_CHECKS = [
  'nmls',
  'full_name',
  'individual_nmls_id',
  'company_legal_name',
  'company_nmls_id',
  'address',
  'phone',
  'states',
  'disclosures',
  'company_domain',
  'new_york',
];

/** The step where each publish check gets fixed. */
export function publishCheckStep(id: string): EditorStep {
  if (id === 'free_calculator' || id === 'affordability') return 'calculators';
  if (id === 'plan') return 'plan';
  if (id === 'company_attestation' || id === 'database' || id === 'db_update') return 'preview';
  return 'profile';
}

function isEditorStep(value: string): value is EditorStep {
  return EDITOR_STEPS.some((step) => step.id === value);
}

export function LoEditor({
  initialProfile,
  initialPicks,
  checkoutAvailable,
  checkoutNotice,
  initialStep = 'profile',
  initialPlan = null,
  creditCents = 0,
}: {
  initialProfile: LoDraftProfile;
  initialPicks: LoCalculatorPick[];
  checkoutAvailable: boolean;
  checkoutNotice: 'success' | 'cancel' | null;
  initialStep?: EditorStep;
  initialPlan?: Pick<ResolvedLoPlan, 'billing' | 'addon'> | null;
  creditCents?: number;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [form, setForm] = useState(() => editorFormFromProfile(initialProfile, initialPicks));
  const [error, setError] = useState<string | null>(null);
  /** Items the server named when it refused to publish. */
  const [publishIssues, setPublishIssues] = useState<{ id: string; label: string }[]>([]);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState<EditorStep>(initialStep);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [billing, setBilling] = useState<BillingPeriod>(initialPlan?.billing ?? 'monthly');
  const [addon, setAddon] = useState<CalculatorAddon>(
    () => initialPlan?.addon ?? suggestCalculatorAddon(initialPicks.length),
  );
  const [removeBranding, setRemoveBranding] = useState(initialProfile.hide_powered_by === true);
  const [companyAttested, setCompanyAttested] = useState(false);
  const [approvalSnapshot, setApprovalSnapshot] = useState<string | null>(null);
  const [attestationCleared, setAttestationCleared] = useState(false);

  const picks = useMemo(() => editorPicksForForm(form), [form]);
  const licensingNow = useMemo(() => companyLicensingKey(editorLicensingSnapshot(form)), [form]);
  const licensingDrift = useMemo(
    () => companyLicensingChanged(profile, editorLicensingSnapshot(form)),
    [form, profile],
  );
  const attestationHolds = companyAttested && approvalSnapshot === licensingNow;
  const storedApproval = companyAttestationIsCurrent(profile) && !licensingDrift;
  const attestationMet = attestationHolds || (profile.published && storedApproval);
  // A changed name in the form needs a new NMLS check, the same as the database rule.
  const nameUnchanged = form.full_name.trim().toLowerCase() === (profile.full_name ?? '').trim().toLowerCase();
  const tier = loPlanTier(profile);
  // Unsaved checkbox counts in the preview; the server stamps the real time on save.
  const newYorkConfirmedAt = form.ny_dfs_confirm === null ? profile.ny_dfs_lo_confirmed_at : form.ny_dfs_confirm ? (profile.ny_dfs_lo_confirmed_at ?? 'pending') : null;
  const fields = useMemo(
    () =>
      publishFieldsFromEditor(form, {
        nmls_manually_verified: nameUnchanged && profile.nmls_manually_verified,
        nmls_verified_id: nameUnchanged ? profile.nmls_verified_id : null,
        published: profile.published,
        billing_exempt: profile.billing_exempt,
        subscription_status: profile.subscription_status,
        company_attested_at: attestationMet ? (profile.company_attested_at ?? 'pending') : null,
        company_attestation_text: attestationMet ? COMPANY_APPROVAL_ATTESTATION : null,
        ny_dfs_lo_confirmed_at: newYorkConfirmedAt,
      }),
    [
      newYorkConfirmedAt,
      form,
      nameUnchanged,
      profile.nmls_manually_verified,
      profile.nmls_verified_id,
      profile.published,
      profile.billing_exempt,
      profile.subscription_status,
      profile.company_attested_at,
      attestationMet,
    ],
  );
  const checks = loProfilePublishChecklist(fields, picks);
  const ready = isLoProfileReadyToPublish(fields, picks);
  const subscriptionActive = loSubscriptionAllowsPublish(profile);
  const nmlsVerified = loNmlsVerified(fields);
  const savedNmlsVerified = loNmlsVerified(profile);
  // QR codes are free on every plan. Flyers: the free plan gets its free ones, a plan that ended gets none.
  const flyersOpen = tier !== 'lapsed';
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
  const individualNmls = normalizeNmlsId(form.individual_nmls_id);
  const companyNmls = normalizeNmlsId(form.company_nmls_id);
  const applyState = preapprovalLinkState(form.preapproval_url);
  const labelCheck = parsePreapprovalLabel(form.preapproval_label);
  const stepIndex = EDITOR_STEPS.findIndex((item) => item.id === step);
  const pageLabel = form.full_name.trim() ? `${form.full_name.trim()}'s page` : profile.slug;
  const publishDisabled = pending || !ready || profile.published;
  const previewMessage: LoPreviewFrameMessage = {
    type: LO_PREVIEW_MESSAGE,
    slug: profile.slug,
    profile: {
      ...editorPreviewProfile(form, profile),
      showPoweredBy: profile.billing_exempt || tier === 'free' || tier === 'lapsed' ? true : !removeBranding,
    },
    picks:
      tier === 'free'
        ? form.free_calculator
          ? [{ slug: form.free_calculator, sortOrder: 0 }]
          : []
        : picks.map((pick) => ({ slug: pick.calculator_slug, sortOrder: pick.sort_order })),
    showDraftBanner: !profile.published,
  };
  const showAside = step === 'profile' || step === 'branding' || step === 'calculators' || step === 'leads' || step === 'preview';

  useEffect(() => {
    const fromHash = window.location.hash.replace('#', '');
    if (isEditorStep(fromHash)) setStep(fromHash);
    function onHash() {
      const next = window.location.hash.replace('#', '');
      if (isEditorStep(next)) setStep(next);
    }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!companyAttested || approvalSnapshot === null) return;
    if (approvalSnapshot !== licensingNow) {
      setCompanyAttested(false);
      setApprovalSnapshot(null);
    }
  }, [approvalSnapshot, companyAttested, licensingNow]);

  function go(next: EditorStep) {
    setStep(next);
    setMenuOpen(false);
    setMobilePreview(false);
    if (typeof window !== 'undefined') {
      const url = `${window.location.pathname}${window.location.search}#${next}`;
      window.history.replaceState(null, '', url);
    }
  }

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

  function checkMet(id: string) {
    return checks.find((item) => item.id === id)?.met === true;
  }

  function stepDone(id: EditorStep) {
    if (id === 'profile') return PROFILE_CHECKS.every(checkMet);
    if (id === 'branding') return !colorInvalid;
    if (id === 'calculators') return tier === 'free' ? Boolean(form.free_calculator) : checkMet('affordability');
    if (id === 'leads') return applyState !== 'bad';
    if (id === 'plan') return true;
    return profile.published && ready;
  }

  async function saveDraft(includeCalculators = true): Promise<boolean> {
    setError(null);
    setSaved(null);
    setPending(true);
    try {
      const payload = editorFormToBody(form);
      if (!includeCalculators) delete payload.calculators;
      const response = await fetch('/api/lo/draft', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        profile?: LoDraftProfile;
        picks?: LoCalculatorPick[];
        error?: string;
        attestationCleared?: boolean;
      };
      if (!response.ok || !body.ok || !body.profile) {
        setError(body.error ?? UNAVAILABLE);
        return false;
      }
      setProfile(body.profile);
      setForm(editorFormFromProfile(body.profile, body.picks ?? picks));
      if (body.attestationCleared) setAttestationCleared(true);
      setSaved(
        body.profile.published
          ? 'Changes saved. Your live page is updated. No need to publish again.'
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

  async function continueNext() {
    const didSave = await saveDraft();
    if (!didSave) return;
    if (stepIndex < EDITOR_STEPS.length - 1) go(EDITOR_STEPS[stepIndex + 1].id);
  }

  async function setPublished(published: boolean) {
    setError(null);
    setSaved(null);
    setPublishIssues([]);
    if (published) {
      const didSave = await saveDraft();
      if (!didSave) return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/lo/publish', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ published, company_attested: published ? attestationHolds : false }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        profile?: LoDraftProfile;
        error?: string;
        checks?: { id: string; label: string; met: boolean }[];
      };
      if (!response.ok || !body.ok || !body.profile) {
        setError(body.error ?? UNAVAILABLE);
        setPublishIssues((body.checks ?? []).filter((item) => !item.met));
        return;
      }
      setProfile(body.profile);
      if (published) {
        setCompanyAttested(false);
        setApprovalSnapshot(null);
        setAttestationCleared(false);
      }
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
    const saved = await saveDraft(!subscriptionActive);
    if (!saved) return;
    setPending(true);
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          billing,
          addon,
          removeBranding,
          calculators: form.calculators,
          auto_renewal_agreed: true,
        }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        url?: string;
        updated?: boolean;
        picks?: LoCalculatorPick[];
        error?: string;
      };
      if (body.ok && body.url) {
        window.location.assign(body.url);
        return;
      }
      if (body.ok && body.updated) {
        if (body.picks) {
          const next = body.picks.map((pick) => pick.calculator_slug);
          setForm((current) => ({ ...current, calculators: next }));
        }
        setSaved('Plan updated. Stripe prorates the change.');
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

  async function uploadAsset(kind: 'photo' | 'logo', file: File) {
    setError(null);
    setPending(true);
    try {
      const body = new FormData();
      body.set('kind', kind);
      body.set('file', file);
      const response = await fetch('/api/lo/assets', { method: 'POST', body });
      const payload = (await response.json()) as { ok?: boolean; url?: string; error?: string };
      if (!response.ok || !payload.ok || !payload.url) {
        setError(payload.error ?? UNAVAILABLE);
        return;
      }
      setField(kind === 'photo' ? 'photo_url' : 'logo_url', payload.url);
      setSaved(kind === 'photo' ? 'Photo saved.' : 'Logo saved.');
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setPending(false);
    }
  }

  async function removeAsset(kind: 'photo' | 'logo') {
    setError(null);
    setPending(true);
    try {
      const response = await fetch('/api/lo/assets', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        setError(payload.error ?? UNAVAILABLE);
        return;
      }
      setField(kind === 'photo' ? 'photo_url' : 'logo_url', '');
      setSaved(kind === 'photo' ? 'Photo removed.' : 'Logo removed.');
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setPending(false);
    }
  }

  function onAssetFile(kind: 'photo' | 'logo', event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void uploadAsset(kind, file);
  }

  // A live page updates on every save, so the button says so instead of "Save draft".
  const saveLabel = profile.published ? 'Save changes' : 'Save draft';
  const onRatio = getContrastRatio(tokens.color, tokens.on);
  const textRatio = getContrastRatio(tokens.text, BRAND_WHITE);
  const onPass = onRatio >= MIN_TEXT_CONTRAST;
  const textPass = textRatio >= MIN_TEXT_CONTRAST;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: editorColors.bg, color: editorColors.ink, overflowX: 'hidden' }}>
      <LoTopBar
        showLogo={false}
        pageLabel={pageLabel}
        pill={{ text: profile.published ? 'Published' : 'Draft', tone: profile.published ? 'published' : 'draft' }}
        actions={
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <FlowButton kind="secondary" size="sm" href={`/lo/${profile.slug}`} target="_blank" rel="noopener noreferrer" sx={{ '@media (max-width:860px)': { display: 'none' } }}>
              Preview
            </FlowButton>
            <FlowButton kind="secondary" size="sm" type="button" disabled={pending} onClick={() => void saveDraft()} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
              {saveLabel}
            </FlowButton>
            {profile.published ? (
              <FlowButton kind="secondary" size="sm" type="button" disabled={pending} onClick={() => void setPublished(false)}>
                Unpublish
              </FlowButton>
            ) : (
              <FlowButton kind="primary" size="sm" type="button" disabled={publishDisabled} aria-describedby={step === 'preview' ? 'publish-checklist' : undefined} onClick={() => void setPublished(true)}>
                Publish
              </FlowButton>
            )}
          </Box>
        }
      />
      <Box
        sx={{
          display: 'none',
          '@media (max-width:860px)': {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 56,
            zIndex: 28,
            bgcolor: '#fff',
            borderBottom: `1px solid ${editorColors.line}`,
            px: 2,
            py: 1,
            fontWeight: 700,
            fontSize: 14,
          },
        }}
      >
        <span>
          Step {stepIndex + 1} of {EDITOR_STEPS.length} · {EDITOR_STEPS[stepIndex].label}
        </span>
        <FlowButton kind="secondary" size="sm" type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          Menu
        </FlowButton>
        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, bgcolor: editorColors.line }}>
          <Box sx={{ height: '100%', width: `${((stepIndex + 1) / EDITOR_STEPS.length) * 100}%`, bgcolor: editorColors.blue }} />
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '272px minmax(0, 1fr)',
          minHeight: 'calc(100vh - 64px)',
          '@media (max-width:860px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
        }}
      >
        <Box
          component="nav"
          aria-label="Setup steps"
          sx={{
            bgcolor: '#fff',
            borderRight: `1px solid ${editorColors.line}`,
            p: '20px 14px',
            position: 'sticky',
            top: 64,
            alignSelf: 'start',
            height: 'calc(100vh - 64px)',
            '@media (max-width:860px)': {
              display: menuOpen ? 'block' : 'none',
              position: 'fixed',
              top: 98,
              left: 0,
              right: 0,
              zIndex: 25,
              height: 'auto',
              borderBottom: `1px solid ${editorColors.line}`,
              boxShadow: '0 8px 24px rgba(11,13,18,.08)',
            },
          }}
        >
          <FlowButton kind="secondary" size="sm" href="/lo/dashboard" sx={{ width: '100%', mb: 2 }}>
            ← Back to dashboard
          </FlowButton>
          <Box component="h2" sx={{ fontSize: 11.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: editorColors.muted, m: '0 10px 10px', fontWeight: 700 }}>
            Set up your page
          </Box>
          {EDITOR_STEPS.map((item, index) => {
            const current = item.id === step;
            const done = stepDone(item.id) && !current;
            return (
              <Box
                component="button"
                type="button"
                key={item.id}
                aria-current={current ? 'step' : undefined}
                onClick={() => go(item.id)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  width: '100%',
                  textAlign: 'left',
                  border: 0,
                  borderRadius: '6px',
                  p: '9px 10px',
                  cursor: 'pointer',
                  font: 'inherit',
                  color: editorColors.ink2,
                  bgcolor: current ? editorColors.blueTint : 'transparent',
                  mb: 0.5,
                }}
              >
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: '6px',
                    display: 'grid',
                    placeItems: 'center',
                    flex: 'none',
                    fontWeight: 700,
                    bgcolor: current ? editorColors.blue : done ? editorColors.okBg : '#F0F2F6',
                    color: current ? '#fff' : done ? editorColors.ok : editorColors.muted,
                  }}
                >
                  {done ? '✓' : index + 1}
                </Box>
                <Box>
                  <Box sx={{ fontWeight: 600, fontSize: 14.5, color: current ? editorColors.blue : editorColors.ink2 }}>{item.label}</Box>
                  <Box sx={{ fontSize: 12, color: editorColors.muted }}>{current ? 'Current' : done ? 'Done' : 'To do'}</Box>
                </Box>
              </Box>
            );
          })}
          <FlowButton kind="text" size="sm" type="button" onClick={() => void signOut()} sx={{ mt: 1 }}>
            Sign out
          </FlowButton>
        </Box>

        <Box component="main" sx={{ p: { xs: '18px 14px 0', sm: '28px 32px 0' }, minWidth: 0 }}>
          <Box sx={{ maxWidth: 1120, mx: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
              <FlowButton kind="secondary" size="sm" href="/lo/dashboard">
                ← Back to dashboard
              </FlowButton>
            </Box>
            {tier === 'lapsed' ? (
              <Note tone="warn">
                Your paid plan ended, so your page is private. Resubscribe in Plan, or switch to the free plan from your{' '}
                <Box component="a" href="/lo/dashboard#plan" sx={{ color: editorColors.blue, fontWeight: 600 }}>
                  dashboard
                </Box>
                .
              </Note>
            ) : null}
            {saved ? <Note tone="ok">{saved}</Note> : null}
            {error ? (
              <Box role="alert" sx={{ color: editorColors.bad, fontWeight: 600, mb: 2 }}>
                {error}
                {publishIssues.length ? (
                  <Box component="ul" data-publish-issues="" sx={{ m: 0, mt: 0.75, pl: 2.5, fontWeight: 500 }}>
                    {publishIssues.map((item) => (
                      <li key={item.id}>
                        Still needed: {item.label}.{' '}
                        <Box
                          component="button"
                          type="button"
                          onClick={() => go(publishCheckStep(item.id))}
                          sx={{ border: 0, p: 0, bgcolor: 'transparent', color: editorColors.blue, textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}
                        >
                          Go to {EDITOR_STEPS.find((entry) => entry.id === publishCheckStep(item.id))?.label}
                        </Box>
                      </li>
                    ))}
                  </Box>
                ) : null}
              </Box>
            ) : null}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: showAside ? { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 400px' } : 'minmax(0, 1fr)',
                gap: 3.5,
                alignItems: 'start',
              }}
            >
            <Box sx={{ minWidth: 0 }}>
            {showAside && step !== 'preview' ? (
              <FlowButton kind="secondary" size="sm" type="button" onClick={() => setMobilePreview((open) => !open)} sx={{ mb: 1.5, display: 'none', '@media (max-width:640px)': { display: 'inline-flex' } }}>
                Preview
              </FlowButton>
            ) : null}

            {step === 'profile' ? (
              <ProfileStep
                form={form}
                setField={setField}
                pending={pending}
                onAssetFile={onAssetFile}
                removeAsset={removeAsset}
                verified={savedNmlsVerified && nameUnchanged && (profile.individual_nmls_id ?? '') === form.individual_nmls_id.trim()}
                checkResult={profile.nmls_check_result}
                knownSelected={knownSelected}
                extraStates={extraStates}
                individualNmls={individualNmls}
                companyNmls={companyNmls}
                onKnownStates={setKnownStates}
                onToggleState={toggleState}
                onToggleTemporaryAuthority={(code) => setForm((current) => toggleTemporaryAuthority(current, code))}
                newYorkConfirmed={form.ny_dfs_confirm ?? Boolean(profile.ny_dfs_lo_confirmed_at)}
                onNewYorkConfirm={(value) => setField('ny_dfs_confirm', value)}
                onClear={() => setForm((current) => withLicensedStates(current, []))}
                onStateLicense={(code, key, value) => setForm((current) => setStateLicenseValue(current, code, key, value))}
                onNmlsPaste={(kind, text) => {
                  const result = applyNmlsPaste(form, parseNmlsLicensePaste(text), kind);
                  if (!result.summary.empty) setForm(result.form);
                  return result.summary;
                }}
              />
            ) : null}

            {step === 'branding' ? (
              <Box>
                <StepHeading title="Branding" sub="Pick one color. We handle readable text and the rest of the palette for you." />
                <EditorCard title="Brand color" sub="Used for buttons, the result card, and highlights on your page.">
                  <Box role="group" aria-label="Color swatches" sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', mb: 1.75 }}>
                    {SWATCHES.map(([name, hex]) => {
                      const selected = tokens.color.toLowerCase() === hex.toLowerCase() && parseBrandHex(form.primary_color) !== null;
                      return (
                        <Box
                          component="button"
                          type="button"
                          key={hex}
                          aria-label={`${name} ${hex}`}
                          aria-pressed={selected}
                          onClick={() => setField('primary_color', hex)}
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            border: '3px solid #fff',
                            boxShadow: selected ? `0 0 0 3px ${editorColors.blue}` : `0 0 0 1px ${editorColors.line}`,
                            bgcolor: hex,
                            cursor: 'pointer',
                            color: getContrastRatio(hex, BRAND_WHITE) >= getContrastRatio(hex, BRAND_INK) ? '#fff' : BRAND_INK,
                            fontWeight: 800,
                          }}
                        >
                          {selected ? '✓' : ''}
                        </Box>
                      );
                    })}
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <Box sx={{ flex: 1, maxWidth: 220 }}>
                      <FieldLabel htmlFor="brand-hex">Hex color</FieldLabel>
                      <Box
                        component="input"
                        id="brand-hex"
                        value={form.primary_color}
                        onChange={(event) => setField('primary_color', event.target.value)}
                        spellCheck={false}
                        sx={editorInputSx}
                      />
                    </Box>
                    <Box>
                      <FieldLabel htmlFor="brand-picker">Pick</FieldLabel>
                      <Box
                        component="input"
                        id="brand-picker"
                        type="color"
                        aria-label="Brand color picker"
                        value={tokens.color}
                        onChange={(event) => setField('primary_color', event.target.value)}
                        sx={{ width: 46, height: 46, p: '3px', borderRadius: '6px', border: '1px solid #CDD2DB', bgcolor: '#fff' }}
                      />
                    </Box>
                  </Box>
                  <FieldHelp>{colorInvalid ? 'Enter a hex color, or leave it blank.' : 'Leave blank to use the default blue. Use a 6-digit hex like #0F7C80.'}</FieldHelp>
                </EditorCard>
                <EditorCard title="Readability check" sub="Updates live as you change the color.">
                  <ReadRow label="Text on your color" detail={`${tokens.on.toLowerCase() === BRAND_WHITE ? 'White' : 'Ink'} ${onRatio.toFixed(2)}:1`} swatch={tokens.color} pass={onPass} />
                  <ReadRow label="Text color on white" detail={`${tokens.text.toLowerCase()} ${textRatio.toFixed(2)}:1`} swatch={tokens.text} pass={textPass} />
                  <Box sx={{ color: editorColors.muted, fontSize: 13.5, mt: 1 }}>
                    {tokens.on.toLowerCase() === BRAND_WHITE ? 'Text on this color is white.' : 'Text on this color is dark ink.'}{' '}
                    {textAdjusted ? 'Colored text on white is darkened so it stays readable.' : 'Colored text on white already stays readable.'}
                  </Box>
                  {textAdjusted ? (
                    <Note tone="warn">We darkened your color for text so it stays readable (4.5:1). Buttons keep your exact color.</Note>
                  ) : onPass ? (
                    <Note tone="ok">This color is readable as is.</Note>
                  ) : (
                    <Note tone="warn">Neither white nor dark text reaches 4.5:1 on this color, so the fill was adjusted for readability.</Note>
                  )}
                </EditorCard>
              </Box>
            ) : null}

            {step === 'calculators' && tier === 'free' ? (
              <FreeCalculatorPicker
                value={form.free_calculator}
                onChange={(slug) => setField('free_calculator', slug)}
                onUpgrade={() => go('plan')}
              />
            ) : null}
            {step === 'calculators' && tier !== 'free' ? (
              <LoCalculatorPicker
                slugs={form.calculators}
                addon={addon}
                onAddonChange={setAddon}
                onChange={(calculators) => setField('calculators', calculators)}
              />
            ) : null}

            {step === 'leads' ? (
              <Box>
                <StepHeading title="Lead settings" sub="Borrowers choose what to share. Nothing reaches you unless they opt in." />
                {!loHasFeature(tier, 'lead_email') ? <Note tone="info">{UPGRADE_PROMPTS.lead_email} {UPGRADE_PROMPTS.save_share}</Note> : null}
                <EditorCard title="Apply button" sub="Send borrowers to your own application page. Included on every plan. It is a link, not an approval.">
                  <FieldLabel htmlFor="apply-url">Your apply URL</FieldLabel>
                  <Box
                    component="input"
                    id="apply-url"
                    type="url"
                    inputMode="url"
                    value={form.preapproval_url}
                    aria-invalid={applyState === 'bad'}
                    onChange={(event) => setField('preapproval_url', event.target.value)}
                    sx={{ ...editorInputSx, borderColor: applyState === 'bad' ? editorColors.bad : applyState === 'good' ? '#5BB585' : '#CDD2DB' }}
                  />
                  {applyState === 'empty' ? <FieldHelp>Starts with https://. An http link can still be saved.</FieldHelp> : null}
                  {applyState === 'good' ? (
                    <Box sx={{ color: editorColors.ok, fontWeight: 600, fontSize: 13.5, mt: 1 }}>Looks good, opens in a new tab.</Box>
                  ) : null}
                  {applyState === 'bad' ? (
                    <Box sx={{ color: editorColors.bad, fontWeight: 600, fontSize: 13.5, mt: 1 }}>
                      Enter a full web address starting with https://. An http link can still be saved.
                    </Box>
                  ) : null}
                  <Box sx={{ mt: 2 }}>
                    <FieldLabel htmlFor="apply-label">Button text</FieldLabel>
                    <Box
                      component="select"
                      id="apply-label"
                      value={preapprovalLabelId(form.preapproval_label)}
                      aria-invalid={!labelCheck.ok}
                      aria-describedby="apply-label-help"
                      onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                        setField('preapproval_label', event.target.value === DEFAULT_PREAPPROVAL_LABEL_ID ? '' : event.target.value)
                      }
                      sx={{ ...editorInputSx, borderColor: labelCheck.ok ? '#CDD2DB' : editorColors.bad }}
                    >
                      {PREAPPROVAL_LABEL_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {preapprovalLabelText(option.id, companyShortName(form.company_legal_name, form.company_dba))}
                        </option>
                      ))}
                    </Box>
                    <FieldHelp id="apply-label-help">
                      {(() => {
                        const notice = preapprovalNotice(preapprovalLabelId(form.preapproval_label), form.licensed_states);
                        return `Borrowers see this under the button: ${notice.lead ? `${notice.lead} ` : ''}${notice.text}`;
                      })()}
                    </FieldHelp>
                  </Box>
                </EditorCard>
                <EditorCard title="Borrower consent wording">
                  <FieldHelp>Borrowers see this unchecked. You cannot edit the wording.</FieldHelp>
                  <Box sx={{ border: '1px dashed #B9C3D3', borderRadius: '10px', p: '14px', bgcolor: '#FAFBFD', mt: 1.5 }}>
                    <Box component="label" sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start', fontSize: 14 }}>
                      <Box component="input" type="checkbox" disabled checked={false} readOnly sx={{ mt: '3px' }} />
                      <span>{leadOptInLabel(form.full_name.trim() || 'your loan officer')}</span>
                    </Box>
                    <FieldHelp>{leadConsentText(form.full_name.trim() || 'your loan officer', form.company_dba.trim() || form.company_legal_name.trim() || 'your company')}</FieldHelp>
                  </Box>
                </EditorCard>
              </Box>
            ) : null}

            {step === 'plan' ? (
              <PlanStep
                slug={profile.slug}
                pickCount={form.calculators.length}
                billing={billing}
                onBilling={setBilling}
                addon={addon}
                onAddon={setAddon}
                removeBranding={removeBranding}
                onRemoveBranding={setRemoveBranding}
                profile={profile}
                subscriptionActive={subscriptionActive}
                checkoutAvailable={checkoutAvailable}
                checkoutNotice={checkoutNotice}
                pending={pending}
                creditCents={creditCents}
                nmlsVerified={savedNmlsVerified}
                onCheckout={() => void startCheckout()}
              />
            ) : null}

            {step === 'preview' ? (
              <Box>
                <StepHeading
                  title="Preview & publish"
                  sub={
                    profile.published
                      ? 'Look it over the way a borrower will. Your page is live, and each save updates it right away.'
                      : 'Look it over the way a borrower will. Visitors see a not-found page until you publish.'
                  }
                />
                {profile.published && ready ? (
                  <Box sx={{ border: '1.5px solid #9BD3B4', bgcolor: editorColors.okBg, borderRadius: '10px', p: 2.5, mb: 2.5 }}>
                    <Box component="h2" sx={{ m: 0, color: '#0A5C33' }}>Your page is live</Box>
                    <Box sx={{ mt: 0.5 }}>Share it with borrowers. dett.io/lo/{profile.slug}</Box>
                    <FlowButton
                      kind="secondary"
                      size="sm"
                      type="button"
                      sx={{ mt: 1.5 }}
                      onClick={() => {
                        const link = loPageUrl(profile.slug);
                        if (navigator.clipboard) {
                          void navigator.clipboard.writeText(link).then(
                            () => setSaved('Link copied.'),
                            () => setSaved(link),
                          );
                        }
                      }}
                    >
                      Copy link
                    </FlowButton>
                  </Box>
                ) : null}
                <EditorCard title="Ready to publish?" sub="Your settings at a glance.">
                  <Box id="publish-checklist" component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                    <Box component="li" sx={{ fontWeight: 700, mb: 1 }}>
                      Publish checklist
                    </Box>
                    {checks.map((item) => (
                      <Box component="li" key={item.id} sx={{ display: 'flex', gap: 1.25, py: 1, borderTop: `1px solid ${editorColors.line}`, fontSize: 14.5 }}>
                        <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: item.met ? editorColors.okBg : editorColors.warnBg, color: item.met ? editorColors.ok : editorColors.warn, display: 'grid', placeItems: 'center', flex: 'none', fontSize: 13 }}>
                          {item.met ? '✓' : '!'}
                        </Box>
                        <span>
                          {item.met ? 'Done' : 'Needed'}: {item.label}
                        </span>
                      </Box>
                    ))}
                  </Box>
                  {tier === 'free' ? (
                    <FieldHelp>You are on the free plan. No credit card needed. Your page shows 1 calculator and a &quot;Powered by Dett.io&quot; link.</FieldHelp>
                  ) : null}
                  {profile.published && !ready ? (
                    <FieldHelp>The checklist is incomplete. After you save, visitors see a not-found page until it is complete.</FieldHelp>
                  ) : null}
                  {profile.published && ready ? (
                    <FieldHelp>Your page is public at dett.io/lo/{profile.slug}. Saved changes show there right away.</FieldHelp>
                  ) : null}
                  {!nmlsVerified ? (
                    <FieldHelp>Publishing stays off until Dett.io approves your NMLS ID. It is pending authorization.</FieldHelp>
                  ) : null}
                  <Box
                    component="label"
                    htmlFor="company-approval"
                    sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start', mt: 2, fontSize: 14.5, lineHeight: 1.45 }}
                  >
                    <Box
                      component="input"
                      id="company-approval"
                      type="checkbox"
                      checked={companyAttested}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setCompanyAttested(checked);
                        setApprovalSnapshot(checked ? licensingNow : null);
                      }}
                      sx={{ mt: '3px', flex: 'none' }}
                    />
                    <span>{COMPANY_APPROVAL_ATTESTATION}</span>
                  </Box>
                  <FieldHelp>
                    This confirmation is required to publish. Changing your company details, states, license details, apply link or label, Equal Housing logo, office address, phone, or company website clears it and unpublishes the page until you confirm again.
                  </FieldHelp>
                  {licensingDrift || attestationCleared ? <Note tone="warn">{COMPANY_ATTESTATION_CLEARED_REASON}</Note> : null}
                </EditorCard>
                <EditorCard
                  title="QR code for your page"
                  sub={
                    profile.published && ready
                      ? 'Free on every plan. Put it on business cards, open house signs, and flyers. It opens your page.'
                      : 'Free on every plan. It opens your page. Scans show a not-found page until your page is live.'
                  }
                >
                  <QrCodePanel url={withQrSource(loPageUrl(profile.slug))} fileBase={`dett-${profile.slug}`} />
                </EditorCard>
                <EditorCard
                  title="Property flyers"
                  sub={
                    flyersOpen
                      ? `Co-branded listing flyers with the agent. Each one opens your calculators prefilled with the home's numbers and has its own QR code. Your first ${FREE_FLYERS_PER_NMLS} are free on any plan. After that, the ${SOLO_PLAN_NAME} plan makes more at $${PAGE_COST_DOLLARS} each from credits. Each lasts ${PROPERTY_PAGE_LIFE_DAYS} days.`
                      : UPGRADE_PROMPTS.flyers
                  }
                >
                  {flyersOpen ? (
                    <FlowButton kind="secondary" size="sm" href="/lo/flyers">
                      Make a flyer
                    </FlowButton>
                  ) : (
                    <FlowButton kind="secondary" size="sm" type="button" onClick={() => go('plan')}>
                      {`See the ${SOLO_PLAN_NAME} plan`}
                    </FlowButton>
                  )}
                </EditorCard>
              </Box>
            ) : null}

            </Box>
            {showAside ? (
              <Box sx={{ position: { lg: 'sticky' }, top: 84, '@media (max-width:640px)': { display: mobilePreview || step === 'preview' ? 'block' : 'none', mb: 2.5 } }}>
                <LoLivePreview
                  message={previewMessage}
                  mode={previewMode}
                  onMode={setPreviewMode}
                  label={step === 'preview' ? 'Borrower view' : 'Live preview'}
                />
              </Box>
            ) : null}
            </Box>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.5,
                py: 2.5,
                mt: 1,
                borderTop: `1px solid ${editorColors.line}`,
                '@media (max-width:640px)': {
                  position: 'fixed',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  bgcolor: '#fff',
                  px: '14px',
                  py: '10px',
                  zIndex: 40,
                  boxShadow: '0 -6px 16px rgba(11,13,18,.08)',
                },
              }}
            >
              <FlowButton kind="secondary" type="button" disabled={stepIndex === 0} onClick={() => go(EDITOR_STEPS[Math.max(0, stepIndex - 1)].id)} sx={{ '@media (max-width:640px)': { flex: '0 0 auto' } }}>
                Back
              </FlowButton>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <FlowButton kind="secondary" type="button" disabled={pending} onClick={() => void saveDraft()} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                  {saveLabel}
                </FlowButton>
                {stepIndex < EDITOR_STEPS.length - 1 ? (
                  <FlowButton type="button" disabled={pending} onClick={() => void continueNext()}>
                    Continue
                  </FlowButton>
                ) : null}
              </Box>
            </Box>
            <Box sx={{ '@media (max-width:640px)': { pb: 10 } }}>
              <LoLegalLine />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function StepHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography component="h1" sx={{ fontSize: { xs: 23, sm: 28 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
        {title}
      </Typography>
      <Typography sx={{ color: editorColors.muted, mt: 0.5, mb: 0, maxWidth: 640 }}>{sub}</Typography>
    </Box>
  );
}

function ReadRow({ label, detail, swatch, pass }: { label: string; detail: string; swatch: string; pass: boolean }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, alignItems: 'center', py: 1.25, borderTop: `1px solid ${editorColors.line}`, '&:first-of-type': { borderTop: 0 } }}>
      <span>
        <Box component="i" sx={{ display: 'inline-block', width: 14, height: 14, borderRadius: '4px', bgcolor: swatch, mr: 0.75, verticalAlign: '-2px', border: '1px solid rgba(0,0,0,.15)' }} />
        {label}: <b>{detail}</b>
      </span>
      <Box sx={{ bgcolor: pass ? editorColors.okBg : editorColors.badBg, color: pass ? editorColors.ok : editorColors.bad, borderRadius: '4px', px: 1.25, py: '2px', fontSize: 12.5, fontWeight: 700 }}>
        {pass ? 'Pass' : 'Fail'}
      </Box>
    </Box>
  );
}

function ProfileStep({
  form,
  setField,
  pending,
  onAssetFile,
  removeAsset,
  verified,
  checkResult,
  knownSelected,
  extraStates,
  individualNmls,
  companyNmls,
  onKnownStates,
  onToggleState,
  onToggleTemporaryAuthority,
  onClear,
  onStateLicense,
  newYorkConfirmed,
  onNewYorkConfirm,
  onNmlsPaste,
}: {
  form: LoEditorForm;
  setField: <Key extends keyof LoEditorForm>(key: Key, value: LoEditorForm[Key]) => void;
  pending: boolean;
  onAssetFile: (kind: 'photo' | 'logo', event: ChangeEvent<HTMLInputElement>) => void;
  removeAsset: (kind: 'photo' | 'logo') => void;
  verified: boolean;
  checkResult: NmlsCheckResult | null;
  knownSelected: { code: string; name: string }[];
  extraStates: string[];
  individualNmls: string | null;
  companyNmls: string | null;
  onKnownStates: (selected: readonly { code: string }[]) => void;
  onToggleState: (code: string) => void;
  onToggleTemporaryAuthority: (code: string) => void;
  onClear: () => void;
  onStateLicense: (code: string, key: keyof StateLicenseInfo, value: string) => void;
  newYorkConfirmed: boolean;
  onNewYorkConfirm: (value: boolean) => void;
  onNmlsPaste: (kind: NmlsPasteKind, text: string) => NmlsFillSummary;
}) {
  return (
    <Box>
      <StepHeading title="Your profile" sub="This is what borrowers see at the top of your page." />
      <EditorCard title="About you" sub="Name, photo, and a one-line intro.">
        <FieldLabel>Photo</FieldLabel>
        <Dropzone
          preview={form.photo_url ? <Box component="img" src={form.photo_url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <CircleFallback label={initials(form.full_name)} />}
          inputId="photo-file"
          title="Drop a photo here or browse"
          detail="JPG, PNG, or WebP. 5 MB max. Square works best."
          pending={pending}
          onFile={(event) => onAssetFile('photo', event)}
          onRemove={form.photo_url ? () => removeAsset('photo') : undefined}
          round
        />
        <FieldLabel htmlFor="photo-url">Photo link</FieldLabel>
        <Box component="input" id="photo-url" value={form.photo_url} onChange={(event) => setField('photo_url', event.target.value)} sx={editorInputSx} />
        <FieldHelp>Optional http or https link. Leave blank to show initials. A file upload replaces this link.</FieldHelp>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 2 }}>
          <LabeledInput id="lo-name" label="Name" value={form.full_name} onChange={(value) => setField('full_name', value)} />
          <LabeledInput id="lo-title" label="Title" value={form.title} maxLength={60} onChange={(value) => setField('title', value.slice(0, 60))} help="60 characters max. Shown in place of a generic role." />
        </Box>
        <Box sx={{ mt: 2 }}>
          <FieldLabel htmlFor="lo-tagline">
            One-line tagline
            <Box component="span" sx={{ ml: 'auto', fontWeight: 500, color: editorColors.muted }}>
              {form.tagline.length}/200
            </Box>
          </FieldLabel>
          <Box component="input" id="lo-tagline" value={form.tagline} maxLength={200} onChange={(event) => setField('tagline', event.target.value.slice(0, 200))} sx={editorInputSx} />
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 2 }}>
          <LabeledInput id="lo-legal" label="Company legal name" value={form.company_legal_name} onChange={(value) => setField('company_legal_name', value)} />
          <Box>
            <FieldLabel>Company logo</FieldLabel>
            <Dropzone
              preview={
                form.logo_url ? (
                  <Box component="img" src={form.logo_url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                ) : (
                  <Box sx={{ fontWeight: 800 }}>{initials(form.company_legal_name || form.company_dba)}</Box>
                )
              }
              inputId="logo-file"
              title="Upload logo"
              detail="JPG, PNG, or WebP. 5 MB max."
              pending={pending}
              onFile={(event) => onAssetFile('logo', event)}
              onRemove={form.logo_url ? () => removeAsset('logo') : undefined}
            />
          </Box>
        </Box>
        <Box sx={{ mt: 2 }}>
          <LabeledInput id="lo-dba" label="DBA" value={form.company_dba} onChange={(value) => setField('company_dba', value)} help="Leave blank when the company has no DBA." />
        </Box>
        <Box sx={{ mt: 2 }}>
          <LabeledInput
            id="lo-company-domain"
            label="Company website domain"
            value={form.company_domain}
            onChange={(value) => setField('company_domain', value)}
            help="For example example.com. Required to publish. Your apply button says it opens your company's site only when the link is on this domain."
          />
        </Box>
        <Box sx={{ mt: 2 }}>
          <FieldLabel htmlFor="lo-address">Company office address</FieldLabel>
          <TextField id="lo-address" value={form.address} onChange={(event) => setField('address', event.target.value)} multiline minRows={2} fullWidth />
        </Box>
      </EditorCard>
      <LicensingFields
        form={form}
        verified={verified}
        checkResult={checkResult}
        knownSelected={knownSelected}
        extraStates={extraStates}
        individualNmls={individualNmls}
        companyNmls={companyNmls}
        onKnownStates={onKnownStates}
        onToggleState={onToggleState}
        onToggleTemporaryAuthority={onToggleTemporaryAuthority}
        newYorkConfirmed={newYorkConfirmed}
        onNewYorkConfirm={onNewYorkConfirm}
        onClear={onClear}
        onStateLicense={onStateLicense}
        onEqualHousing={(value) => setField('equal_housing_variant', value)}
        onIndividualNmls={(value) => setField('individual_nmls_id', value)}
        onCompanyNmls={(value) => setField('company_nmls_id', value)}
        onNmlsPaste={onNmlsPaste}
      />
      <EditorCard title="Contact" sub="Used by the Call and Email buttons.">
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <LabeledInput id="lo-phone" label="Phone" value={form.phone} onChange={(value) => setField('phone', value)} />
          <LabeledInput id="lo-email" label="Public email" type="email" value={form.email} onChange={(value) => setField('email', value)} />
        </Box>
      </EditorCard>
    </Box>
  );
}

function LabeledInput({
  id,
  label,
  value,
  onChange,
  help,
  type = 'text',
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  type?: string;
  maxLength?: number;
}) {
  return (
    <Box>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Box component="input" id={id} type={type} value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} sx={editorInputSx} />
      {help ? <FieldHelp>{help}</FieldHelp> : null}
    </Box>
  );
}

function Dropzone({
  preview,
  inputId,
  title,
  detail,
  pending,
  onFile,
  onRemove,
  round = false,
}: {
  preview: ReactNode;
  inputId: string;
  title: string;
  detail: string;
  pending: boolean;
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove?: () => void;
  round?: boolean;
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, border: '2px dashed #B9C3D3', borderRadius: '10px', p: '14px', bgcolor: '#FAFBFD', mb: 1.5 }}>
      <Box sx={{ width: round ? 72 : 56, height: round ? 72 : 56, borderRadius: round ? '50%' : '4px', bgcolor: '#DDE2EA', overflow: 'hidden', flex: 'none', display: 'grid', placeItems: 'center' }}>
        {preview}
      </Box>
      <Box sx={{ fontSize: 13.5, color: editorColors.muted }}>
        <Box component="label" htmlFor={inputId} sx={{ color: editorColors.ink, fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'block' }}>
          {title}
        </Box>
        {detail}
        <Box component="input" id={inputId} type="file" accept="image/jpeg,image/png,image/webp" disabled={pending} onChange={onFile} sx={{ display: 'none' }} />
        {onRemove ? (
          <Box component="button" type="button" onClick={onRemove} disabled={pending} sx={{ display: 'block', mt: 0.5, border: 0, background: 'none', color: editorColors.blue, fontWeight: 600, cursor: 'pointer', p: 0, font: 'inherit' }}>
            Remove
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}

function CircleFallback({ label }: { label: string }) {
  return <Box sx={{ fontWeight: 800, fontSize: 18 }}>{label}</Box>;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LO';
  return `${parts[0][0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}
