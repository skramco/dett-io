'use client';

import { FLYER_AGENT_INSIGHTS_NOTE } from '@/lib/realtor/copy';
import { Box, Typography } from '@mui/material';
import { useRef, useState, type ChangeEvent } from 'react';
import { QrCodePanel } from '@/components/lo/QrCodePanel';
import { EditorCard, FieldHelp, FieldLabel, FlowButton, LoLegalLine, Note, editorColors, editorInputSx } from '@/components/lo/editor/ui';
import { FREE_FLYERS_PER_NMLS, PAGE_COST_CENTS, PAGE_COST_DOLLARS, PROPERTY_PAGE_LIFE_DAYS } from '@/lib/lo/editorPlan';
import { UPGRADE_PROMPTS } from '@/lib/lo/tier';
import { withQrSource } from '@/lib/lo/analytics';
import {
  FLYER_DEFAULT_DOWN_PAYMENT_PERCENT,
  FLYER_REALTOR_BIO_MAX,
  FLYER_GALLERY_PHOTOS,
  FLYER_MAX_PHOTOS,
  FLYER_PRINT_PHOTOS,
  FLYER_RESPA_ATTESTATION,
  flyerPrintPhotos,
  sanitizeFlyer,
  type FlyerData,
} from '@/lib/lo/flyer';
import { loPropertyPagePath, loPropertyPageUrl } from '@/lib/lo/publicUrls';

export interface FlyerListItem {
  id: string;
  address: string;
  mlsNumber: string | null;
  publishedAt: string;
  expiresAt: string;
  photos: string[];
  /** Page one picks as saved; empty means the first three. */
  printPhotos: string[];
  printGallery: boolean;
}

type NumberField =
  | 'listPrice'
  | 'annualPropertyTax'
  | 'hoaMonthly'
  | 'insuranceAnnual'
  | 'downPaymentPercent'
  | 'bedrooms'
  | 'bathrooms'
  | 'squareFootage'
  | 'yearBuilt';

interface FormState {
  address: string;
  mlsNumber: string;
  numbers: Record<NumberField, string>;
  headline: string;
  photos: string[];
  listingPhotos: string[];
  realtor: { name: string; brokerage: string; license: string; phone: string; email: string; photoUrl: string; bio: string };
  /** Photos for page one of the printed flyer, at most FLYER_PRINT_PHOTOS. */
  printPhotos: string[];
  printGallery: boolean;
  /** RentCast extras from the lookup, kept as they came. */
  extras: Pick<FlyerData, 'details' | 'market'>;
}

const NUMBER_FIELDS: { key: NumberField; label: string; help?: string }[] = [
  { key: 'listPrice', label: 'List price ($)' },
  { key: 'annualPropertyTax', label: 'Property tax ($ / year)' },
  { key: 'hoaMonthly', label: 'HOA ($ / month)' },
  { key: 'insuranceAnnual', label: 'Homeowners insurance ($ / year)', help: 'Your estimate. Not in listing data.' },
  { key: 'downPaymentPercent', label: 'Down payment (%)', help: 'Used to prefill your calculators.' },
  { key: 'bedrooms', label: 'Beds' },
  { key: 'bathrooms', label: 'Baths' },
  { key: 'squareFootage', label: 'Square feet' },
  { key: 'yearBuilt', label: 'Year built' },
];

function emptyForm(address = ''): FormState {
  return {
    address,
    mlsNumber: '',
    numbers: {
      listPrice: '',
      annualPropertyTax: '',
      hoaMonthly: '',
      insuranceAnnual: '',
      downPaymentPercent: String(FLYER_DEFAULT_DOWN_PAYMENT_PERCENT),
      bedrooms: '',
      bathrooms: '',
      squareFootage: '',
      yearBuilt: '',
    },
    headline: '',
    photos: [],
    listingPhotos: [],
    realtor: { name: '', brokerage: '', license: '', phone: '', email: '', photoUrl: '', bio: '' },
    printPhotos: [],
    printGallery: false,
    extras: { details: null, market: null },
  };
}

function formFromDraft(draft: FlyerData): FormState {
  const base = emptyForm(draft.address);
  for (const field of NUMBER_FIELDS) {
    const value = draft[field.key];
    if (value !== null) base.numbers[field.key] = String(value);
  }
  base.mlsNumber = draft.mlsNumber ?? '';
  base.headline = draft.headline ?? '';
  base.extras = { details: draft.details, market: draft.market };
  base.printPhotos = flyerPrintPhotos(draft);
  base.printGallery = draft.printGallery;
  base.photos = [...draft.photos];
  base.listingPhotos = draft.photoSource === 'listing' ? [...draft.photos] : [];
  if (draft.realtor) {
    base.realtor = {
      name: draft.realtor.name,
      brokerage: draft.realtor.brokerage ?? '',
      license: draft.realtor.license ?? '',
      phone: draft.realtor.phone ?? '',
      email: draft.realtor.email ?? '',
      photoUrl: draft.realtor.photoUrl ?? '',
      bio: draft.realtor.bio ?? '',
    };
  }
  return base;
}

function flyerFromForm(form: FormState): FlyerData | null {
  const fromListing = form.photos.some((photo) => form.listingPhotos.includes(photo));
  return sanitizeFlyer({
    address: form.address,
    mlsNumber: form.mlsNumber,
    ...form.numbers,
    headline: form.headline,
    photos: form.photos,
    photoSource: fromListing ? 'listing' : 'upload',
    realtor: form.realtor.name.trim() ? form.realtor : null,
    printPhotos: form.printPhotos,
    printGallery: form.printGallery,
    ...form.extras,
  });
}

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(parsed);
}

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.set('file', file);
  const response = await fetch('/api/lo/flyers/photos', { method: 'POST', body });
  const json = (await response.json().catch(() => null)) as { ok?: boolean; url?: string; error?: string } | null;
  if (!response.ok || !json?.ok || !json.url) throw new Error(json?.error ?? 'That upload did not finish.');
  return json.url;
}

export function FlyerStudio({
  slug,
  live,
  paidPlan,
  freePlan = false,
  nmlsVerified,
  exempt,
  freeLeft: initialFreeLeft,
  creditCents,
  initialFlyers,
}: {
  slug: string;
  live: boolean;
  /** Paid or sample page: free flyers, then $2 of credit each. */
  paidPlan: boolean;
  /** Free plan: the free flyers only, then an upgrade. */
  freePlan?: boolean;
  /** Free flyers are keyed by the approved NMLS ID, so flyers wait for approval. */
  nmlsVerified: boolean;
  exempt: boolean;
  /** Free flyers left for this NMLS ID, across every account. null when unknown. */
  freeLeft: number | null;
  /** Credit balance in cents. Each flyer after the free ones spends 200. */
  creditCents: number;
  initialFlyers: FlyerListItem[];
}) {
  const canPublish = (paidPlan || freePlan) && nmlsVerified;
  const [lookupAddress, setLookupAddress] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState<'lookup' | 'upload' | 'publish' | 'agent' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attested, setAttested] = useState(false);
  const [flyers, setFlyers] = useState(initialFlyers);
  const [balance, setBalance] = useState(creditCents);
  const [freeLeft, setFreeLeft] = useState(initialFreeLeft);
  const [openQr, setOpenQr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  /** The published flyer whose print photos and page 2 are being edited. */
  const [editing, setEditing] = useState<{ id: string; printPhotos: string[]; printGallery: boolean } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const realtorInput = useRef<HTMLInputElement>(null);

  const now = Date.now();
  const flyer = form ? flyerFromForm(form) : null;
  const needsAttestation = Boolean(form?.realtor.name.trim());

  async function lookUp() {
    setError(null);
    setNotice(null);
    setBusy('lookup');
    try {
      const response = await fetch('/api/lo/flyers/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address: lookupAddress }),
      });
      const json = (await response.json().catch(() => null)) as { ok?: boolean; draft?: FlyerData; error?: string } | null;
      if (!response.ok || !json?.ok || !json.draft) {
        setError(json?.error ?? 'That lookup did not finish. Try again, or enter the details by hand.');
        return;
      }
      setForm(formFromDraft(json.draft));
      setAttested(false);
      const found = json.draft.listPrice !== null || json.draft.photos.length > 0;
      setNotice(found ? 'Check every value before you publish. Listing data can be out of date.' : 'We found no listing for that address. Enter the details by hand.');
    } catch {
      setError('That lookup did not finish. Try again, or enter the details by hand.');
    } finally {
      setBusy(null);
    }
  }

  function update(patch: Partial<FormState>) {
    setForm((current) => (current ? { ...current, ...patch } : current));
  }

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!form || files.length === 0) return;
    setBusy('upload');
    setError(null);
    try {
      const room = FLYER_MAX_PHOTOS - form.photos.length;
      const urls: string[] = [];
      for (const file of files.slice(0, Math.max(0, room))) urls.push(await uploadImage(file));
      setForm((current) => {
        if (!current) return current;
        const photos = [...current.photos, ...urls].slice(0, FLYER_MAX_PHOTOS);
        // New uploads fill any open print slots.
        const printPhotos = [...current.printPhotos, ...urls.filter((url) => photos.includes(url))].slice(0, FLYER_PRINT_PHOTOS);
        return { ...current, photos, printPhotos: photos.filter((p) => printPhotos.includes(p)) };
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'That upload did not finish.');
    } finally {
      setBusy(null);
    }
  }

  async function setRealtorPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!form || !file) return;
    setBusy('upload');
    setError(null);
    try {
      const url = await uploadImage(file);
      setForm((current) => (current ? { ...current, realtor: { ...current.realtor, photoUrl: url } } : current));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'That upload did not finish.');
    } finally {
      setBusy(null);
    }
  }

  async function findAgent() {
    if (!form) return;
    setBusy('agent');
    setError(null);
    try {
      const response = await fetch('/api/lo/flyers/agent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: form.realtor.name, address: form.address }),
      });
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        agent?: { photoUrl: string | null; bio: string | null; brokerage: string | null; phone: string | null; email: string | null; license: string | null };
      } | null;
      if (!response.ok || !json?.ok || !json.agent) {
        setError(json?.error ?? 'No profile matched. Fill in the details by hand.');
        return;
      }
      const agent = json.agent;
      setForm((current) =>
        current
          ? {
              ...current,
              realtor: {
                ...current.realtor,
                brokerage: agent.brokerage ?? current.realtor.brokerage,
                license: agent.license ?? current.realtor.license,
                phone: current.realtor.phone || agent.phone || '',
                email: current.realtor.email || agent.email || '',
                photoUrl: agent.photoUrl ?? current.realtor.photoUrl,
                bio: agent.bio ?? current.realtor.bio,
              },
            }
          : current,
      );
      setNotice('Filled from the agent’s Realtor.com profile. Check it before you publish.');
    } catch {
      setError('No profile matched. Fill in the details by hand.');
    } finally {
      setBusy(null);
    }
  }

  function movePhoto(index: number, toFront: boolean) {
    if (!form) return;
    const photos = [...form.photos];
    const [photo] = photos.splice(index, 1);
    if (toFront) photos.unshift(photo);
    update({ photos, printPhotos: toFront ? form.printPhotos : form.printPhotos.filter((p) => p !== photo) });
  }

  function togglePrintPhoto(photo: string) {
    if (!form) return;
    const on = form.printPhotos.includes(photo);
    if (!on && form.printPhotos.length >= FLYER_PRINT_PHOTOS) return;
    const picked = on ? form.printPhotos.filter((p) => p !== photo) : [...form.printPhotos, photo];
    update({ printPhotos: form.photos.filter((p) => picked.includes(p)) });
  }

  async function publish() {
    if (!flyer) return;
    setBusy('publish');
    setError(null);
    try {
      const response = await fetch('/api/lo/property-pages', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ flyer, respaAttested: attested }),
      });
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        pageId?: string;
        error?: string;
        charged?: 'free' | 'credit' | 'exempt';
        freeLeft?: number;
      } | null;
      if (!response.ok || !json?.ok || !json.pageId) {
        setError(json?.error ?? 'That flyer did not publish. Try again shortly.');
        return;
      }
      const published = new Date();
      const expires = new Date(published.getTime() + PROPERTY_PAGE_LIFE_DAYS * 24 * 60 * 60 * 1000);
      setFlyers((current) => [
        {
          id: json.pageId!,
          address: flyer.address,
          mlsNumber: flyer.mlsNumber,
          publishedAt: published.toISOString(),
          expiresAt: expires.toISOString(),
          photos: flyer.photos,
          printPhotos: flyer.printPhotos,
          printGallery: flyer.printGallery,
        },
        ...current,
      ]);
      if (json.charged === 'credit') setBalance((current) => current - PAGE_COST_CENTS);
      if (typeof json.freeLeft === 'number' && !exempt) setFreeLeft(json.freeLeft);
      setOpenQr(json.pageId);
      setForm(null);
      setLookupAddress('');
      setNotice('Flyer published. Its QR code and printable version are below.');
    } catch {
      setError('That flyer did not publish. Try again shortly.');
    } finally {
      setBusy(null);
    }
  }

  function startEdit(item: FlyerListItem) {
    if (editing?.id === item.id) {
      setEditing(null);
      return;
    }
    setEditing({ id: item.id, printPhotos: flyerPrintPhotos(item), printGallery: item.printGallery });
  }

  function toggleEditPhoto(item: FlyerListItem, photo: string) {
    if (!editing) return;
    const on = editing.printPhotos.includes(photo);
    if (!on && editing.printPhotos.length >= FLYER_PRINT_PHOTOS) return;
    const picked = on ? editing.printPhotos.filter((p) => p !== photo) : [...editing.printPhotos, photo];
    setEditing({ ...editing, printPhotos: item.photos.filter((p) => picked.includes(p)) });
  }

  async function saveEdit() {
    if (!editing) return;
    setSavingEdit(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/lo/flyers/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ printPhotos: editing.printPhotos, printGallery: editing.printGallery }),
      });
      const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string; printPhotos?: string[]; printGallery?: boolean } | null;
      if (!response.ok || !json?.ok) {
        setError(json?.error ?? 'Those print settings were not saved. Try again shortly.');
        return;
      }
      const id = editing.id;
      setFlyers((current) =>
        current.map((item) =>
          item.id === id ? { ...item, printPhotos: json.printPhotos ?? editing.printPhotos, printGallery: json.printGallery ?? editing.printGallery } : item,
        ),
      );
      setEditing(null);
      setNotice('Saved. The printable flyer uses your new photos.');
    } catch {
      setError('Those print settings were not saved. Try again shortly.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteFlyer(id: string) {
    setDeleting(id);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/lo/flyers/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      // 404 means it is already gone, so drop it from the list too.
      if (!response.ok && response.status !== 404) {
        setError(json?.error ?? 'That flyer was not deleted. Try again shortly.');
        return;
      }
      setFlyers((current) => current.filter((item) => item.id !== id));
      if (openQr === id) setOpenQr(null);
      setConfirmDelete(null);
      setNotice('Flyer deleted. Its link and QR code now open your page.');
    } catch {
      setError('That flyer was not deleted. Try again shortly.');
    } finally {
      setDeleting(null);
    }
  }

  const needsCredits = paidPlan && !exempt && freeLeft === 0 && balance < PAGE_COST_CENTS;
  const freeUsedUp = !paidPlan && freePlan && freeLeft === 0;
  const publishBlocked =
    !flyer ||
    flyer.listPrice === null ||
    !canPublish ||
    !live ||
    needsCredits ||
    freeUsedUp ||
    (needsAttestation && !attested) ||
    busy !== null;

  return (
    <Box sx={{ maxWidth: 880, mx: 'auto', px: 2, py: { xs: 3, md: 5 } }}>
      <Box component="a" href="/lo/dashboard" sx={{ color: editorColors.blue, fontSize: 14, fontWeight: 600 }}>
        Back to your dashboard
      </Box>
      <Typography component="h1" sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, letterSpacing: '-0.02em', mt: 1.5 }}>
        Property flyers
      </Typography>
      <Typography sx={{ color: editorColors.muted, mt: 0.5, mb: 3 }}>
        Co-branded with the listing agent. Each flyer gets its own link and QR code, and opens your calculators prefilled with this
        home&apos;s numbers. Your first {FREE_FLYERS_PER_NMLS} flyers are free, then ${PAGE_COST_DOLLARS} each from your credits. Each
        flyer is live {PROPERTY_PAGE_LIFE_DAYS} days, then the link goes to your page.
        {exempt || freeLeft === null ? null : ` Free flyers left: ${freeLeft}.`}
        {exempt || !paidPlan ? null : ` Credit: $${(Math.max(0, balance) / 100).toFixed(2)}.`}
      </Typography>

      {freePlan && !paidPlan && !freeUsedUp ? (
        <Note tone="info">
          The free plan includes your first {FREE_FLYERS_PER_NMLS} flyers. More flyers come with the Solo Originator plan.{' '}
          <Box component="a" href="/lo/edit#plan" sx={{ color: editorColors.blue, fontWeight: 600 }}>
            See the Solo Originator plan
          </Box>
        </Note>
      ) : null}
      {!paidPlan && (!freePlan || freeUsedUp) ? (
        <Note tone="warn">
          {UPGRADE_PROMPTS.flyers}{' '}
          <Box component="a" href="/lo/edit#plan" sx={{ color: editorColors.blue, fontWeight: 600 }}>
            See the Solo Originator plan
          </Box>
        </Note>
      ) : null}
      {(paidPlan || freePlan) && !nmlsVerified ? (
        <Note tone="warn">Flyers publish after Dett.io approves your NMLS ID. It is pending authorization.</Note>
      ) : null}
      {paidPlan && !exempt && freeLeft === 0 && balance < PAGE_COST_CENTS ? (
        <Note tone="warn">
          Your free flyers are used. Each flyer now takes ${PAGE_COST_DOLLARS} of credit.{' '}
          <Box component="a" href="/lo/dashboard#credits" sx={{ color: editorColors.blue, fontWeight: 600 }}>
            Buy credits
          </Box>
        </Note>
      ) : null}
      {!live ? <Note tone="warn">Publish your loan officer page first. Flyers live under it.</Note> : null}
      {notice ? <Note tone="ok">{notice}</Note> : null}
      {error ? (
        <Box role="alert">
          <Note tone="warn">{error}</Note>
        </Box>
      ) : null}

      <EditorCard title="New flyer" sub="Look up the listing, check the details, add the agent, and publish." sx={{ mt: 2.5 }}>
        <FieldLabel htmlFor="flyer-lookup">Property address</FieldLabel>
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            void lookUp();
          }}
          sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}
        >
          <Box
            component="input"
            id="flyer-lookup"
            value={lookupAddress}
            placeholder="123 Main St, Austin, TX 78701"
            onChange={(event: ChangeEvent<HTMLInputElement>) => setLookupAddress(event.target.value)}
            sx={{ ...editorInputSx, flex: '1 1 280px', width: 'auto' }}
          />
          <FlowButton type="submit" disabled={busy !== null || lookupAddress.trim().length < 8}>
            {busy === 'lookup' ? 'Looking up…' : 'Look up'}
          </FlowButton>
          <FlowButton
            kind="text"
            type="button"
            onClick={() => {
              setForm(emptyForm(lookupAddress));
              setNotice(null);
            }}
          >
            Enter by hand
          </FlowButton>
        </Box>
        <FieldHelp>Lookups are free. You pay only when you publish.</FieldHelp>

        {form ? (
          <Box sx={{ mt: 3 }}>
            <FieldLabel htmlFor="flyer-address">Address shown on the flyer</FieldLabel>
            <Box component="input" id="flyer-address" value={form.address} onChange={(event: ChangeEvent<HTMLInputElement>) => update({ address: event.target.value })} sx={editorInputSx} />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2, mt: 2 }}>
              {NUMBER_FIELDS.map((field) => (
                <Box key={field.key}>
                  <FieldLabel htmlFor={`flyer-${field.key}`}>{field.label}</FieldLabel>
                  <Box
                    component="input"
                    id={`flyer-${field.key}`}
                    inputMode="decimal"
                    value={form.numbers[field.key]}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      update({ numbers: { ...form.numbers, [field.key]: event.target.value } })
                    }
                    sx={editorInputSx}
                  />
                  {field.help ? <FieldHelp>{field.help}</FieldHelp> : null}
                </Box>
              ))}
            </Box>

            <Box sx={{ mt: 2 }}>
              <FieldLabel htmlFor="flyer-mls">MLS # (optional)</FieldLabel>
              <Box
                component="input"
                id="flyer-mls"
                maxLength={24}
                value={form.mlsNumber}
                placeholder="2245187"
                onChange={(event: ChangeEvent<HTMLInputElement>) => update({ mlsNumber: event.target.value })}
                sx={editorInputSx}
              />
              <FieldHelp>Shown on the flyer and in its link, so searches for the MLS number can find it.</FieldHelp>
            </Box>

            <Box sx={{ mt: 2 }}>
              <FieldLabel htmlFor="flyer-headline">Headline (optional)</FieldLabel>
              <Box
                component="input"
                id="flyer-headline"
                maxLength={120}
                value={form.headline}
                placeholder="Updated kitchen, walk to the park"
                onChange={(event: ChangeEvent<HTMLInputElement>) => update({ headline: event.target.value })}
                sx={editorInputSx}
              />
            </Box>

            <Typography component="h3" sx={{ fontWeight: 700, fontSize: 16, mt: 3 }}>
              Photos
            </Typography>
            <FieldHelp>
              The first photo is the main one on the live page. Listing photos come from the listing service; remove any you don&apos;t want, or upload the
              agent&apos;s own. Tick up to {FLYER_PRINT_PHOTOS} for the printed flyer ({form.printPhotos.length} of {FLYER_PRINT_PHOTOS} picked); the first one you tick in this order is the large photo.
            </FieldHelp>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
              {form.photos.map((photo, index) => (
                <Box key={photo} sx={{ position: 'relative', width: 120 }}>
                  <Box component="img" src={photo} alt={`Photo ${index + 1}`} sx={{ width: 120, height: 90, objectFit: 'cover', borderRadius: '6px', display: 'block' }} />
                  <Box
                    component="label"
                    sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: 12, mt: 0.5, cursor: 'pointer', color: form.printPhotos.includes(photo) ? 'inherit' : editorColors.muted }}
                  >
                    <input
                      type="checkbox"
                      checked={form.printPhotos.includes(photo)}
                      disabled={!form.printPhotos.includes(photo) && form.printPhotos.length >= FLYER_PRINT_PHOTOS}
                      onChange={() => togglePrintPhoto(photo)}
                    />
                    On printed flyer
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                    {index > 0 ? (
                      <FlowButton kind="text" size="sm" type="button" onClick={() => movePhoto(index, true)} sx={{ px: 0.5, minWidth: 0 }}>
                        Make main
                      </FlowButton>
                    ) : (
                      <Box sx={{ fontSize: 12, color: editorColors.muted, pt: 0.75 }}>Main</Box>
                    )}
                    <FlowButton kind="text" size="sm" type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => movePhoto(index, false)} sx={{ px: 0.5, minWidth: 0 }}>
                      Remove
                    </FlowButton>
                  </Box>
                </Box>
              ))}
            </Box>
            {form.photos.length > form.printPhotos.length ? (
              <Box component="label" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 1.5, fontSize: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.printGallery} onChange={(event) => update({ printGallery: event.target.checked })} style={{ marginTop: 3 }} />
                <span>
                  Add a second printed page with a photo gallery
                  <Box component="span" sx={{ display: 'block', fontSize: 12, color: editorColors.muted }}>
                    Shows up to {FLYER_GALLERY_PHOTOS} of the photos that aren&apos;t on page one.
                  </Box>
                </span>
              </Box>
            ) : null}
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(event) => void addPhotos(event)} />
            <FlowButton
              kind="secondary"
              size="sm"
              type="button"
              sx={{ mt: 1.5 }}
              disabled={busy !== null || form.photos.length >= FLYER_MAX_PHOTOS}
              onClick={() => photoInput.current?.click()}
            >
              {busy === 'upload' ? 'Uploading…' : 'Upload photos'}
            </FlowButton>

            <Typography component="h3" sx={{ fontWeight: 700, fontSize: 16, mt: 3 }}>
              Listing agent
            </Typography>
            <FieldHelp>Shown next to you on the flyer. Leave the name blank for a flyer with only your branding.</FieldHelp>
            <FlowButton
              kind="secondary"
              size="sm"
              type="button"
              sx={{ mt: 1.5 }}
              disabled={busy !== null || form.realtor.name.trim().length < 3}
              onClick={() => void findAgent()}
            >
              {busy === 'agent' ? 'Searching…' : 'Fill from Realtor.com profile'}
            </FlowButton>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1.5 }}>
              {(
                [
                  ['name', 'Name'],
                  ['brokerage', 'Brokerage'],
                  ['license', 'License number'],
                  ['phone', 'Phone'],
                  ['email', 'Email'],
                ] as const
              ).map(([key, label]) => (
                <Box key={key}>
                  <FieldLabel htmlFor={`realtor-${key}`}>{label}</FieldLabel>
                  <Box
                    component="input"
                    id={`realtor-${key}`}
                    value={form.realtor[key]}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      update({ realtor: { ...form.realtor, [key]: event.target.value } })
                    }
                    sx={editorInputSx}
                  />
                </Box>
              ))}
              <Box>
                <FieldLabel>Agent photo</FieldLabel>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  {form.realtor.photoUrl ? (
                    <Box component="img" src={form.realtor.photoUrl} alt="" sx={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover' }} />
                  ) : null}
                  <input ref={realtorInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => void setRealtorPhoto(event)} />
                  <FlowButton kind="secondary" size="sm" type="button" disabled={busy !== null} onClick={() => realtorInput.current?.click()}>
                    {form.realtor.photoUrl ? 'Replace' : 'Upload'}
                  </FlowButton>
                </Box>
              </Box>
            </Box>

            <Box sx={{ mt: 2 }}>
              <FieldLabel htmlFor="realtor-bio">Agent bio (optional)</FieldLabel>
              <Box
                component="textarea"
                id="realtor-bio"
                rows={4}
                maxLength={FLYER_REALTOR_BIO_MAX}
                value={form.realtor.bio}
                onChange={(event: ChangeEvent<HTMLTextAreaElement>) => update({ realtor: { ...form.realtor, bio: event.target.value } })}
                sx={{ ...editorInputSx, height: 'auto', py: 1.25, resize: 'vertical' }}
              />
              <FieldHelp>{FLYER_AGENT_INSIGHTS_NOTE}</FieldHelp>
            </Box>

            {needsAttestation ? (
              <Box component="label" sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start', mt: 3, fontSize: 14 }}>
                <input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} style={{ marginTop: 3 }} />
                <span>{FLYER_RESPA_ATTESTATION}</span>
              </Box>
            ) : null}

            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mt: 3 }}>
              <FlowButton type="button" disabled={publishBlocked} onClick={() => void publish()}>
                {busy === 'publish'
                  ? 'Publishing…'
                  : exempt || (freeLeft !== null && freeLeft > 0)
                    ? 'Publish flyer (free)'
                    : `Publish flyer (uses $${PAGE_COST_DOLLARS} of credit)`}
              </FlowButton>
              <FlowButton kind="text" type="button" onClick={() => setForm(null)}>
                Cancel
              </FlowButton>
              {!flyer ? <FieldHelp>Add a full address to publish.</FieldHelp> : flyer.listPrice === null ? <FieldHelp>Add the list price to publish.</FieldHelp> : null}
            </Box>
          </Box>
        ) : null}
      </EditorCard>

      <EditorCard title="Your flyers" sub={flyers.length ? undefined : 'Flyers you publish show up here with their QR codes.'}>
        {flyers.map((item) => {
          const expired = Date.parse(item.expiresAt) <= now;
          const url = loPropertyPageUrl(slug, item.id, item);
          const path = loPropertyPagePath(slug, item.id, item);
          // QR codes keep the short id link: fewer modules, easier scans. It redirects to the readable URL.
          const qrUrl = loPropertyPageUrl(slug, item.id);
          return (
            <Box key={item.id} sx={{ py: 1.75, borderTop: `1px solid ${editorColors.line}`, '&:first-of-type': { borderTop: 0, pt: 0 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }}>{item.address}</Typography>
                  <Typography sx={{ fontSize: 13, color: expired ? editorColors.bad : editorColors.muted }}>
                    {expired
                      ? `Expired ${formatDate(item.expiresAt)}. The link now opens your page.`
                      : `Live through ${formatDate(item.expiresAt)}`}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {expired ? null : (
                    <>
                      <FlowButton kind="secondary" size="sm" href={path} target="_blank" rel="noopener">
                        Open
                      </FlowButton>
                      <FlowButton kind="secondary" size="sm" href={`${path}/print`} target="_blank" rel="noopener">
                        Print
                      </FlowButton>
                      <FlowButton kind="text" size="sm" type="button" onClick={() => setOpenQr(openQr === item.id ? null : item.id)}>
                        {openQr === item.id ? 'Hide QR' : 'QR code'}
                      </FlowButton>
                    </>
                  )}
                  {expired || item.photos.length === 0 ? null : (
                    <FlowButton kind="text" size="sm" type="button" aria-expanded={editing?.id === item.id} onClick={() => startEdit(item)}>
                      {editing?.id === item.id ? 'Close editor' : 'Edit flyer'}
                    </FlowButton>
                  )}
                  <FlowButton
                    kind="text"
                    size="sm"
                    type="button"
                    disabled={deleting !== null}
                    onClick={() => setConfirmDelete(confirmDelete === item.id ? null : item.id)}
                  >
                    Delete
                  </FlowButton>
                </Box>
              </Box>
              {confirmDelete === item.id ? (
                <Box
                  role="alert"
                  sx={{ mt: 1.5, p: 1.5, border: `1px solid ${editorColors.bad}`, borderRadius: 1, display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <Typography sx={{ fontSize: 14, flex: '1 1 260px' }}>
                    Delete this flyer for good? Its link and QR code will open your page instead. The free flyer or $
                    {PAGE_COST_DOLLARS} of credit it used is not refunded.
                  </Typography>
                  <FlowButton size="sm" type="button" disabled={deleting === item.id} onClick={() => void deleteFlyer(item.id)}>
                    {deleting === item.id ? 'Deleting…' : 'Delete flyer'}
                  </FlowButton>
                  <FlowButton kind="text" size="sm" type="button" disabled={deleting === item.id} onClick={() => setConfirmDelete(null)}>
                    Keep it
                  </FlowButton>
                </Box>
              ) : null}
              {editing?.id === item.id ? (
                <Box sx={{ mt: 1.5, p: 1.5, border: `1px solid ${editorColors.line}`, borderRadius: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 15 }}>Printed flyer photos</Typography>
                  <FieldHelp>
                    Tick up to {FLYER_PRINT_PHOTOS} for page one ({editing.printPhotos.length} of {FLYER_PRINT_PHOTOS} picked). The first one in this order prints large.
                    Changes are free and keep the same expiry date.
                  </FieldHelp>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                    {item.photos.map((photo, index) => {
                      const on = editing.printPhotos.includes(photo);
                      return (
                        <Box key={photo} component="label" sx={{ width: 104, cursor: 'pointer', opacity: on || editing.printPhotos.length < FLYER_PRINT_PHOTOS ? 1 : 0.5 }}>
                          <Box component="img" src={photo} alt={`Photo ${index + 1}`} sx={{ width: 104, height: 78, objectFit: 'cover', borderRadius: '6px', display: 'block', outline: on ? '3px solid var(--mui-palette-primary-main, #196bc0)' : 'none' }} />
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: 12, mt: 0.5 }}>
                            <input
                              type="checkbox"
                              checked={on}
                              disabled={!on && editing.printPhotos.length >= FLYER_PRINT_PHOTOS}
                              onChange={() => toggleEditPhoto(item, photo)}
                            />
                            On printed flyer
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                  {item.photos.length > editing.printPhotos.length ? (
                    <Box component="label" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 1.5, fontSize: 14, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={editing.printGallery}
                        onChange={(event) => setEditing({ ...editing, printGallery: event.target.checked })}
                        style={{ marginTop: 3 }}
                      />
                      <span>
                        Add a second printed page with a photo gallery
                        <Box component="span" sx={{ display: 'block', fontSize: 12, color: editorColors.muted }}>
                          Shows up to {FLYER_GALLERY_PHOTOS} of the photos that aren&apos;t on page one.
                        </Box>
                      </span>
                    </Box>
                  ) : null}
                  <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
                    <FlowButton size="sm" type="button" disabled={savingEdit} onClick={() => void saveEdit()}>
                      {savingEdit ? 'Saving…' : 'Save'}
                    </FlowButton>
                    <FlowButton kind="text" size="sm" type="button" disabled={savingEdit} onClick={() => setEditing(null)}>
                      Cancel
                    </FlowButton>
                  </Box>
                </Box>
              ) : null}
              {openQr === item.id && !expired ? (
                <Box sx={{ mt: 1.5 }}>
                  <QrCodePanel url={withQrSource(qrUrl)} fileBase={`dett-${slug}-flyer-${item.id.slice(0, 8)}`} caption={url} />
                </Box>
              ) : null}
            </Box>
          );
        })}
      </EditorCard>
      <LoLegalLine />
    </Box>
  );
}
