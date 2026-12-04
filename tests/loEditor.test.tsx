import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { LoCalculatorWorkspace } from '../components/lo/LoCalculatorWorkspace';
import { LoEditor } from '../components/lo/LoEditor';
import { ProfileHeader } from '../components/lo/ProfileHeader';
import { saveLoDraft, setLoPublished, type ClaimStore } from '../lib/lo/auth/claim';
import { draftPatchFromBody, type LoDraftProfile } from '../lib/lo/auth/slugClaim';
import { EMBED_CALCULATOR_SLUGS } from '../lib/embed/catalog';
import {
  applyLicensingLineTemplate,
  canDraftLicensingLines,
  draftSaveFromBody,
  editorFormFromProfile,
  editorFormToBody,
  editorPreviewProfile,
  editorPicksFromList,
  fillEmptyStateDisclosures,
  licensingDraftForState,
  moveCalculatorSlug,
  planCalculatorPickWrites,
  publishFieldsFromEditor,
  selectAllLicenseStates,
  toggleCalculatorSlug,
  withLicensedStates,
  type LoEditorForm,
} from '../lib/lo/editor';
import {
  COMPANY_APPROVAL_ATTESTATION,
  COMPANY_ATTESTATION_CLEARED_REASON,
  companyLicensingChanged,
} from '../lib/lo/attestation';
import { licensingLineDraft } from '../lib/lo/licensingLine';
import { nmlsConsumerAccessUrl } from '../lib/lo/display';
import { sniffImageType } from '../lib/lo/assets';
import { planDueToday, suggestCalculatorAddon } from '../lib/lo/editorPlan';
import { createDettTheme } from '../lib/theme/createDettTheme';
import {
  isLoProfilePublishable,
  isLoProfileReadyToPublish,
  loProfilePublishChecklist,
  type LoCalculatorPick,
} from '../lib/lo/profile';
import { filterLicenseStates, US_LICENSE_STATES } from '../lib/lo/states';
import { locations } from '../lib/locations/locationData';
import { brandColorTokens } from '../lib/theme/contrast';

const root = path.join(__dirname, '..');

function draft(overrides: Partial<LoDraftProfile> = {}): LoDraftProfile {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    slug: 'casey-demo',
    full_name: 'Casey Demo',
    photo_url: null,
    title: 'Loan Officer',
    logo_url: null,
    tagline: 'Sample page.',
    individual_nmls_id: '0000001',
    company_legal_name: 'Fictional Harbor Mortgage LLC',
    company_dba: null,
    company_nmls_id: '0000002',
    address: '100 Sample Street, Austin, TX 78701',
    phone: '512-555-0100',
    email: 'casey@example.com',
    preapproval_url: null,
    primary_color: '#F2B705',
    licensed_states: ['TX'],
    state_disclosures: { TX: 'Sample Texas licensing line.' },
    equal_housing_variant: 'opportunity',
    nmls_manually_verified: true,
    published: false,
    billing_exempt: false,
    subscription_status: 'active',
    company_attested_at: null,
    company_attestation_text: null,
    free_calculator_slug: 'affordability',
    free_plan_chosen: false,
    temporary_authority_states: [],
    nmls_verified_id: null,
    nmls_check_result: null,
    nmls_checked_at: null,
    ...overrides,
  };
}

function memoryStore(owned: LoDraftProfile | null, picks: LoCalculatorPick[] = []) {
  let profile = owned;
  let rows = picks;
  const store: ClaimStore = {
    async ownedProfile() {
      return profile;
    },
    async slugTaken() {
      return new Set();
    },
    async createProfile() {
      throw new Error('unused');
    },
    async ensureAffordabilityPick() {},
    async updateProfile(_id, _userId, patch) {
      if (!profile) return null;
      profile = { ...profile, ...patch };
      return profile;
    },
    async loadPicks() {
      return rows;
    },
    async replacePicks(_id, next) {
      rows = [...next];
    },
    async calculatorAllowance() {
      return { enforce: false, maxPicks: 16 };
    },
    async setPublished(_id, _userId, published, attestation) {
      if (!profile) return null;
      profile = attestation
        ? {
            ...profile,
            published,
            company_attested_at: attestation.company_attested_at,
            company_attestation_text: attestation.company_attestation_text,
          }
        : { ...profile, published };
      return profile;
    },
    async clearCompanyAttestation() {
      if (!profile) return null;
      profile = { ...profile, published: false, company_attested_at: null, company_attestation_text: null };
      return profile;
    },
  };
  return {
    store,
    saved: () => profile,
    picks: () => rows,
  };
}

const readyPicks: LoCalculatorPick[] = [
  { calculator_slug: 'affordability', sort_order: 0 },
  { calculator_slug: 'refinance', sort_order: 1 },
];

describe('loan officer editor constraints', () => {
  it('locks Affordability first and rejects unknown slugs', () => {
    expect(editorPicksFromList(['refinance', 'affordability', 'refinance', 'va'])).toEqual({
      ok: true,
      picks: [
        { calculator_slug: 'affordability', sort_order: 0 },
        { calculator_slug: 'refinance', sort_order: 1 },
        { calculator_slug: 'va', sort_order: 2 },
      ],
    });
    expect(editorPicksFromList([])).toEqual({
      ok: true,
      picks: [{ calculator_slug: 'affordability', sort_order: 0 }],
    });
    const unknown = editorPicksFromList(['not-a-calculator']);
    expect(unknown.ok).toBe(false);
    expect(toggleCalculatorSlug(['affordability', 'dti'], 'affordability')).toEqual(['affordability', 'dti']);
    expect(toggleCalculatorSlug(['affordability', 'dti'], 'dti')).toEqual(['affordability']);
    expect(toggleCalculatorSlug(['affordability'], 'fha')).toEqual(['affordability', 'fha']);
    expect(toggleCalculatorSlug(['affordability'], 'made-up')).toEqual(['affordability']);
    expect(moveCalculatorSlug(['affordability', 'dti', 'fha'], 'fha', -1)).toEqual(['affordability', 'fha', 'dti']);
    expect(moveCalculatorSlug(['affordability', 'dti'], 'affordability', 1)).toEqual(['affordability', 'dti']);
    expect(moveCalculatorSlug(['affordability', 'dti'], 'dti', -1)).toEqual(['affordability', 'dti']);
    expect(EMBED_CALCULATOR_SLUGS).toHaveLength(16);
  });

  it('reorders picks without deleting Affordability or colliding on sort order', () => {
    const plan = planCalculatorPickWrites(
      [
        { calculator_slug: 'affordability', sort_order: 0 },
        { calculator_slug: 'dti', sort_order: 1 },
        { calculator_slug: 'fha', sort_order: 2 },
      ],
      [
        { calculator_slug: 'affordability', sort_order: 0 },
        { calculator_slug: 'fha', sort_order: 1 },
        { calculator_slug: 'va', sort_order: 2 },
      ],
    );
    expect(plan.deleteSlugs).toEqual(['dti']);
    expect(plan.deleteSlugs).not.toContain('affordability');
    expect(plan.inserts).toEqual([{ calculator_slug: 'va', sort_order: 2 }]);
    expect(plan.tempUpdates.every((update) => update.sort_order >= 10000)).toBe(true);
    expect(plan.finalUpdates).toEqual([{ calculator_slug: 'fha', sort_order: 1 }]);
  });

  it('drops verification and publish flags from a draft save', async () => {
    const parsed = draftSaveFromBody({
      full_name: 'Casey Demo',
      individual_nmls_id: '0000009',
      company_nmls_id: '12',
      photo_url: 'https://example.com/photo.jpg',
      preapproval_url: 'https://example.com/apply',
      primary_color: '#F2B705',
      licensed_states: ['tx', 'TX', 'CO'],
      state_disclosures: { TX: ' Texas line ', CO: 'Colorado line', CA: 'Ignored.' },
      calculators: ['va', 'affordability'],
      nmls_manually_verified: true,
      published: true,
      company_attested_at: '1999-01-01T00:00:00.000Z',
      company_attestation_text: 'forged',
      slug: 'stolen',
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.patch).toMatchObject({
      full_name: 'Casey Demo',
      individual_nmls_id: '0000009',
      company_nmls_id: '12',
      photo_url: 'https://example.com/photo.jpg',
      preapproval_url: 'https://example.com/apply',
      primary_color: '#f2b705',
      licensed_states: ['TX', 'CO'],
      state_disclosures: { TX: 'Texas line', CO: 'Colorado line' },
    });
    expect(parsed.patch).not.toHaveProperty('nmls_manually_verified');
    expect(parsed.patch).not.toHaveProperty('published');
    expect(parsed.patch).not.toHaveProperty('company_attested_at');
    expect(parsed.patch).not.toHaveProperty('company_attestation_text');
    expect(parsed.picks?.[0]).toEqual({ calculator_slug: 'affordability', sort_order: 0 });
    expect(parsed.picks?.map((pick) => pick.calculator_slug)).toEqual(['affordability', 'va']);

    expect(draftPatchFromBody({ individual_nmls_id: 'ABC' }).ok).toBe(false);
    expect(draftSaveFromBody({ calculators: ['nope'] }).ok).toBe(false);
    expect(draftPatchFromBody({ preapproval_url: 'javascript:alert(1)' }).ok).toBe(false);

    const memory = memoryStore(draft({ full_name: null, nmls_manually_verified: false }));
    const saved = await saveLoDraft(
      'user-1',
      {
        full_name: 'Casey Demo',
        calculators: ['mortgage-cost'],
        nmls_manually_verified: true,
        published: true,
      },
      memory.store,
    );
    expect(saved.status).toBe(200);
    expect(memory.saved()?.nmls_manually_verified).toBe(false);
    expect(memory.saved()?.published).toBe(false);
    expect(memory.saved()?.full_name).toBe('Casey Demo');
    expect(memory.picks().map((pick) => pick.calculator_slug)).toEqual(['affordability', 'mortgage-cost']);
  });

  it('uses the same state list as the location pages', () => {
    expect(US_LICENSE_STATES.map((state) => state.code).sort()).toEqual(
      locations.map((location) => location.stateAbbr).sort(),
    );
    expect(US_LICENSE_STATES).toHaveLength(51);
  });
});

function buttonMarkup(html: string, label: string): string {
  const labelAt = html.indexOf(label);
  const buttonAt = html.lastIndexOf('<button', labelAt);
  return html.slice(buttonAt, labelAt);
}

function controlAfter(html: string, label: string): 'input' | 'textarea' | 'missing' {
  const labelAt = html.indexOf(label);
  const inputAt = html.indexOf('<input', labelAt);
  const areaAt = html.indexOf('<textarea', labelAt);
  if (areaAt !== -1 && (inputAt === -1 || areaAt < inputAt)) return 'textarea';
  if (inputAt !== -1) return 'input';
  return 'missing';
}

describe('licensing line drafts', () => {
  const form = editorFormFromProfile(
    draft({
      licensed_states: ['TX', 'CO'],
      state_disclosures: { TX: 'Sample Texas licensing line.' },
      company_dba: 'Harbor Home Loans',
    }),
    readyPicks,
  );

  it('builds a generic line from entered fields and the state name', () => {
    expect(
      licensingLineDraft(
        {
          fullName: '  Casey Demo ',
          companyLegalName: ' Fictional Harbor Mortgage LLC ',
          companyDba: ' Harbor Home Loans ',
          companyNmlsId: ' 0000002 ',
          individualNmlsId: ' 0000001 ',
        },
        ' Texas ',
      ),
    ).toBe(
      'Fictional Harbor Mortgage LLC, DBA Harbor Home Loans (NMLS ID 0000002). Casey Demo (NMLS ID 0000001), licensed in Texas.',
    );
    expect(
      licensingLineDraft(
        {
          fullName: 'Casey Demo',
          companyLegalName: 'Fictional Harbor Mortgage LLC',
          companyDba: '   ',
          companyNmlsId: '0000002',
          individualNmlsId: '0000001',
        },
        'Colorado',
      ),
    ).toBe(
      'Fictional Harbor Mortgage LLC (NMLS ID 0000002). Casey Demo (NMLS ID 0000001), licensed in Colorado.',
    );
    expect(licensingDraftForState(form, 'DC')).toBe(
      'Fictional Harbor Mortgage LLC, DBA Harbor Home Loans (NMLS ID 0000002). Casey Demo (NMLS ID 0000001), licensed in District of Columbia.',
    );
    expect(licensingDraftForState(form, 'ZZ')).toContain('licensed in ZZ.');
    const line = licensingDraftForState(form, 'TX') ?? '';
    expect(line.length).toBeLessThanOrEqual(500);
    expect(line).not.toMatch(/department|commission|bureau|regulator|division of/i);
    expect(line).not.toMatch(/dett/i);

    expect(licensingLineDraft({ ...formFields(), companyLegalName: '' }, 'Texas')).toBeNull();
    expect(licensingLineDraft({ ...formFields(), fullName: ' ' }, 'Texas')).toBeNull();
    expect(licensingLineDraft({ ...formFields(), companyNmlsId: '12ab' }, 'Texas')).toBeNull();
    expect(licensingLineDraft({ ...formFields(), individualNmlsId: '' }, 'Texas')).toBeNull();
    expect(licensingLineDraft(formFields(), '   ')).toBeNull();

    const company = 'Acme';
    const fullName = 'Ada';
    const prefix = `${company} (NMLS ID 1). ${fullName} (NMLS ID 2), licensed in `;
    const state = 'S'.repeat(500 - prefix.length - 1);
    expect(
      licensingLineDraft(
        { fullName, companyLegalName: company, companyNmlsId: '1', individualNmlsId: '2' },
        state,
      ),
    ).toHaveLength(500);
    expect(
      licensingLineDraft(
        { fullName, companyLegalName: company, companyNmlsId: '1', individualNmlsId: '2' },
        `${state}S`,
      ),
    ).toBeNull();
    expect(draftPatchFromBody({ licensed_states: ['TX'], state_disclosures: { TX: 'x'.repeat(500) } }).ok).toBe(true);
    expect(draftPatchFromBody({ licensed_states: ['TX'], state_disclosures: { TX: 'x'.repeat(501) } }).ok).toBe(false);
  });

  it('fills empty lines and overwrites only through apply-to-all', () => {
    expect(canDraftLicensingLines(form)).toBe(true);
    const filled = fillEmptyStateDisclosures(form);
    expect(filled.TX).toBe('Sample Texas licensing line.');
    expect(filled.CO).toBe(licensingDraftForState(form, 'CO'));
    expect(filled.CA).toBeUndefined();

    const applied = applyLicensingLineTemplate(form);
    expect(applied.TX).toBe(licensingDraftForState(form, 'TX'));
    expect(applied.CO).toBe(licensingDraftForState(form, 'CO'));
    expect(applied.TX).not.toBe(filled.TX);

    const added = withLicensedStates(form, ['TX', 'CO', 'UT']);
    expect(added.licensed_states).toEqual(['TX', 'CO', 'UT']);
    expect(added.state_disclosures.TX).toBe('Sample Texas licensing line.');
    expect(added.state_disclosures.CO).toBeUndefined();
    expect(added.state_disclosures.UT).toBe(licensingDraftForState(form, 'UT'));
    const cleared = withLicensedStates(added, []);
    expect(cleared.licensed_states).toEqual([]);
    expect(cleared.state_disclosures.TX).toBe('Sample Texas licensing line.');

    const nameless = editorFormFromProfile(draft({ full_name: '' }), readyPicks);
    expect(canDraftLicensingLines(nameless)).toBe(false);
    expect(fillEmptyStateDisclosures({ ...nameless, licensed_states: ['TX', 'CO'], state_disclosures: {} }).CO).toBeUndefined();
    expect(applyLicensingLineTemplate({ ...nameless, state_disclosures: { TX: 'Keep me' } }).TX).toBe('Keep me');
    expect(withLicensedStates(nameless, ['TX', 'CO']).state_disclosures.CO).toBeUndefined();

    const huge = editorFormFromProfile(
      draft({ company_legal_name: 'A'.repeat(300), full_name: 'B'.repeat(200) }),
      readyPicks,
    );
    expect(canDraftLicensingLines(huge)).toBe(true);
    expect(licensingDraftForState(huge, 'TX')).toBeNull();
    expect(applyLicensingLineTemplate({ ...huge, state_disclosures: { TX: 'Keep me' } }).TX).toBe('Keep me');
    expect(fillEmptyStateDisclosures({ ...huge, state_disclosures: {} }).TX).toBeUndefined();

    expect(selectAllLicenseStates(['ZZ', 'TX'])[0]).toBe('ZZ');
    expect(selectAllLicenseStates(['ZZ', 'TX'])).toContain('DC');
    expect(selectAllLicenseStates(['ZZ', 'TX'])).toHaveLength(52);
    expect(new Set(selectAllLicenseStates(['ZZ', 'TX'])).size).toBe(52);
    expect(filterLicenseStates('')).toHaveLength(51);
    expect(filterLicenseStates('dc').map((state) => state.code)).toEqual(['DC']);
    expect(filterLicenseStates('wyoming').map((state) => state.code)).toEqual(['WY']);
    expect(filterLicenseStates('tex').map((state) => state.code)).toEqual(['TX']);
    expect(filterLicenseStates('zzz')).toEqual([]);
  });
});

function formFields() {
  return {
    fullName: 'Casey Demo',
    companyLegalName: 'Fictional Harbor Mortgage LLC',
    companyNmlsId: '0000002',
    individualNmlsId: '0000001',
  };
}

describe('verify then publish', () => {
  const form: LoEditorForm = editorFormFromProfile(draft(), readyPicks);

  it('keeps Publish off until verification and the checklist pass', async () => {
    const pending = draft({ nmls_manually_verified: false });
    const fields = publishFieldsFromEditor(editorFormFromProfile(pending, readyPicks), {
      nmls_manually_verified: false,
      published: false,
      billing_exempt: pending.billing_exempt,
      subscription_status: pending.subscription_status,
      company_attested_at: null,
      company_attestation_text: null,
    });
    expect(isLoProfileReadyToPublish(fields, readyPicks)).toBe(false);
    expect(loProfilePublishChecklist(fields, readyPicks).find((item) => item.id === 'nmls')?.met).toBe(false);

    const blocked = await setLoPublished('user-1', { published: true }, memoryStore(pending, readyPicks).store);
    expect(blocked.status).toBe(400);
    if (blocked.body.ok) throw new Error('expected publish to stay off');
    expect(blocked.body.error).toMatch(/checklist/i);

    const incomplete = draft({ phone: null });
    const stillOff = await setLoPublished('user-1', { published: true }, memoryStore(incomplete, readyPicks).store);
    expect(stillOff.status).toBe(400);

    const memory = memoryStore(draft(), readyPicks);
    const missingAttestation = await setLoPublished('user-1', { published: true }, memory.store);
    expect(missingAttestation.status).toBe(400);
    if (missingAttestation.body.ok) throw new Error('expected publish to stay off');
    expect(missingAttestation.body.error).toMatch(/checklist/i);
    expect(memory.saved()?.published).toBe(false);
    expect(memory.saved()?.company_attested_at).toBeNull();

    const forged = await setLoPublished(
      'user-1',
      { published: true, company_attested_at: '1999-01-01T00:00:00.000Z', company_attestation_text: 'forged' },
      memory.store,
    );
    expect(forged.status).toBe(400);
    expect(memory.saved()?.company_attestation_text).toBeNull();

    const published = await setLoPublished('user-1', { published: true, company_attested: true }, memory.store);
    expect(published.status).toBe(200);
    expect(memory.saved()?.published).toBe(true);
    expect(memory.saved()?.company_attestation_text).toBe(COMPANY_APPROVAL_ATTESTATION);
    expect(memory.saved()?.company_attested_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(
      isLoProfilePublishable(
        {
          ...publishFieldsFromEditor(form, {
            nmls_manually_verified: true,
            published: true,
            billing_exempt: false,
            subscription_status: 'active',
            company_attested_at: memory.saved()?.company_attested_at ?? null,
            company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
          }),
        },
        readyPicks,
      ),
    ).toBe(true);

    const hidden = await setLoPublished('user-1', { published: false }, memory.store);
    expect(hidden.status).toBe(200);
    expect(memory.saved()?.published).toBe(false);
    expect(memory.saved()?.nmls_manually_verified).toBe(true);
    expect(memory.saved()?.company_attestation_text).toBe(COMPANY_APPROVAL_ATTESTATION);

    const again = await setLoPublished('user-1', { published: true }, memory.store);
    expect(again.status).toBe(400);
    expect(memory.saved()?.published).toBe(false);

    // Free plan: no subscription needed, but NMLS approval still is. An ended
    // paid plan stays private until the LO picks the free plan.
    const lapsed = await setLoPublished(
      'user-1',
      { published: true, company_attested: true },
      memoryStore(draft({ subscription_status: 'canceled' }), readyPicks).store,
    );
    expect(lapsed.status).toBe(400);
    const downgraded = await setLoPublished(
      'user-1',
      { published: true, company_attested: true },
      memoryStore(draft({ subscription_status: 'canceled', free_plan_chosen: true }), readyPicks).store,
    );
    expect(downgraded.status).toBe(200);

    const free = await setLoPublished(
      'user-1',
      { published: true, company_attested: true },
      memoryStore(draft({ subscription_status: null }), readyPicks).store,
    );
    expect(free.status).toBe(200);

    const freeUnverified = await setLoPublished(
      'user-1',
      { published: true, company_attested: true },
      memoryStore(draft({ subscription_status: null, nmls_manually_verified: false }), readyPicks).store,
    );
    expect(freeUnverified.status).toBe(400);

    const sample = memoryStore(draft({ billing_exempt: true, subscription_status: null }), readyPicks);
    const samplePublished = await setLoPublished('user-1', { published: true, company_attested: true }, sample.store);
    expect(samplePublished.status).toBe(200);
    expect(sample.saved()?.published).toBe(true);
  });

  it('does not let the editor body set verification or publish', () => {
    const body = editorFormToBody(form);
    expect(body).not.toHaveProperty('nmls_manually_verified');
    expect(body).not.toHaveProperty('published');
    expect(body).not.toHaveProperty('company_attested_at');
    expect(body).not.toHaveProperty('company_attestation_text');
    expect(body.calculators).toEqual(['affordability', 'refinance']);
    const tokens = brandColorTokens('#F2B705');
    expect(tokens.on).not.toBe('#ffffff');
    expect(tokens.text).not.toBe('#f2b705');
  });

  it('renders the pending badge, locked Affordability, and a disabled Publish action', () => {
    const pending = draft({ nmls_manually_verified: false, full_name: null, phone: null });
    const html = renderToStaticMarkup(
      <LoEditor
        initialProfile={pending}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable={false}
        checkoutNotice={null}
      />,
    );
    expect(html).toContain('Pending authorization');
    expect(html).not.toContain('Check my NMLS ID');
    expect(html).toContain('Save draft');
    expect(html).toContain('disabled=""');
    expect(html).toContain('Set up your page');
    expect(html).toContain('Live preview');
    expect(html).toContain('Desktop');
    expect(html).toContain('Mobile');
    expect(html).toContain('/lo/preview-frame');
    expect(html).toContain('Dett.io is a DBA of Knowe LLC and is not a lender.');
    expect(html.toLowerCase()).not.toContain('guaranteed');
    expect(html.toLowerCase()).not.toContain('you are approved');
    expect(html.toLowerCase()).not.toContain('will close');
    expect(html).not.toContain('Upgrade with Stripe');

    const calculators = renderToStaticMarkup(
      <LoEditor
        initialProfile={pending}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable={false}
        checkoutNotice={null}
        initialStep="calculators"
      />,
    );
    expect(calculators).toContain('Affordability');
    expect(calculators).toContain('locked first');

    const plan = renderToStaticMarkup(
      <LoEditor
        initialProfile={pending}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable={false}
        checkoutNotice={null}
        initialStep="plan"
      />,
    );
    expect(plan).toContain('Upgrading opens after Dett.io approves your NMLS ID');
    expect(plan).not.toContain('Upgrade with Stripe');

    const preview = renderToStaticMarkup(
      <LoEditor
        initialProfile={pending}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable={false}
        checkoutNotice={null}
        initialStep="preview"
      />,
    );
    expect(preview).toContain('Publish checklist');
    expect(preview).toContain('I confirm my employing company has approved this page and its content');
    expect(preview).toContain('keep my licensing details current.');
    expect(preview).toContain('Needed: Company approval is confirmed');
    expect(preview).toContain('This confirmation is required to publish.');
    expect(preview).toContain('clears it and unpublishes the page until you confirm again.');
    expect(preview).not.toContain(COMPANY_ATTESTATION_CLEARED_REASON);
    const checkbox = preview.slice(preview.indexOf('id="company-approval"'), preview.indexOf('id="company-approval"') + 160);
    expect(checkbox).not.toContain('checked');
    expect(buttonMarkup(preview, 'Publish')).toContain('disabled');

    const readyHtml = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({
          company_attested_at: '2026-11-30T00:00:00.000Z',
          company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
        })}
        initialPicks={readyPicks}
        checkoutAvailable={false}
        checkoutNotice={null}
        initialStep="preview"
      />,
    );
    expect(readyHtml).toContain('Needed: Company approval is confirmed');
    expect(buttonMarkup(readyHtml, 'Publish')).toContain('disabled');

    const liveHtml = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({
          published: true,
          company_attested_at: '2026-11-30T00:00:00.000Z',
          company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
        })}
        initialPicks={readyPicks}
        checkoutAvailable={false}
        checkoutNotice={null}
        initialStep="preview"
      />,
    );
    expect(liveHtml).toContain('Done: Company approval is confirmed');
    expect(liveHtml).not.toContain(COMPANY_ATTESTATION_CLEARED_REASON);
  });

  it('offers hosted checkout and keeps card fields off the page', () => {
    const html = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ subscription_status: null })}
        initialPicks={readyPicks}
        checkoutAvailable
        checkoutNotice="cancel"
        initialStep="plan"
      />,
    );
    expect(html).toContain('Upgrade with Stripe');
    expect(html).toContain('Payment details are entered on Stripe');
    expect(html).toContain('Checkout was canceled');
    expect(html).toContain('No credit card needed');
    expect(html).not.toContain('No free tier');
    expect(html).not.toMatch(/auto top-?up|opening credit/i);
    expect(html).toContain('Dett.io is not a lender');
    expect(html).not.toContain('SAMPLE');
    expect(html).not.toContain('$19');
    const visible = html.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/\sclass="[^"]*"/gi, '').toLowerCase();
    expect(visible).not.toContain('card number');
    expect(visible).not.toContain('cvc');
    expect(visible).not.toContain('cvv');
    expect(html).not.toContain('CardElement');
    expect(buttonMarkup(html, 'Publish')).toContain('disabled');
  });

  it('links to NMLS Consumer Access and keeps licensing lines on one row', () => {
    const html = renderToStaticMarkup(
      <LoEditor initialProfile={draft()} initialPicks={readyPicks} checkoutAvailable={false} checkoutNotice={null} />,
    );
    expect(html).toContain('Look up on NMLS Consumer Access');
    expect(html).toContain(nmlsConsumerAccessUrl('0000001'));
    expect(html).toContain('https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/0000002');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Select all');
    expect(html).toContain('Clear');
    expect(html).toContain('Fill empty from template');
    expect(html).toContain('Apply to all selected states');
    expect(html).toContain('Texas licensing line');
    expect(html).toContain('does not verify or certify');
    expect(html).toContain('This page does not read that site.');
    expect(html).not.toContain('Dett.io verified');
    expect(html.toLowerCase()).not.toContain('guaranteed');
    expect(html.toLowerCase()).not.toContain('you are approved');
    expect(html.toLowerCase()).not.toContain('will close');
    expect(controlAfter(html, 'Texas licensing line')).toBe('input');
    expect(buttonMarkup(html, 'Fill empty from template')).not.toContain('disabled');

    const invalid = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ individual_nmls_id: 'ABC', full_name: '' })}
        initialPicks={readyPicks}
        checkoutAvailable={false}
        checkoutNotice={null}
      />,
    );
    expect(invalid).not.toContain('Look up on NMLS Consumer Access');
    expect(invalid).toContain('Fill stays off until your name');
    expect(buttonMarkup(invalid, 'Fill empty from template')).toContain('disabled');

    const extra = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ licensed_states: ['TX', 'ZZ'] })}
        initialPicks={readyPicks}
        checkoutAvailable={false}
        checkoutNotice={null}
      />,
    );
    expect(extra).toContain('ZZ (saved code)');
    expect(extra).toContain('ZZ licensing line');

    const editorSource = readFileSync(path.join(root, 'components/lo/LoEditor.tsx'), 'utf8');
    const licensingSource = readFileSync(path.join(root, 'lib/lo/licensingLine.ts'), 'utf8');
    expect(editorSource).not.toContain('maxHeight');
    expect(editorSource).not.toContain("overflow: 'auto'");
    expect(editorSource).not.toMatch(/https?:\/\/www\.nmlsconsumeraccess/i);
    // NMLS IDs are approved by hand. The editor never calls an outside NMLS site or the dormant check route.
    expect(editorSource).not.toMatch(/fetch\(\s*['"`]https?:[^)]*nmls/i);
    expect(editorSource).not.toContain("fetch('/api/lo/nmls-check'");
    expect(licensingSource).not.toMatch(/fetch\(|openai|anthropic|generativelanguage|nmlsconsumeraccess/i);
    expect(readFileSync(path.join(root, 'lib/lo/profile.ts'), 'utf8')).not.toMatch(/later step/i);
    expect(readFileSync(path.join(root, 'lib/lo/compliance.ts'), 'utf8')).toContain(
      'State licensing lines are supplied by the loan officer. Dett does not certify them.',
    );
  });

  it('keeps the public rule and the admin flag in the pasteable SQL', () => {
    const schema = readFileSync(path.join(root, 'lib/supabase/schema.sql'), 'utf8');
    const paste = readFileSync(path.join(root, 'lib/supabase/lo-publish.sql'), 'utf8');
    for (const line of [
      'p.published IS TRUE',
      'NEW.published := FALSE',
      'NEW.nmls_manually_verified := OLD.nmls_manually_verified',
      'This page is not ready to publish',
      'Owners delete own lo profile calculators',
      'Affordability stays on the page',
      "WHERE slug = 'REPLACE_WITH_SLUG'",
    ]) {
      expect(paste).toContain(line);
    }
    expect(schema).toContain('p.published IS TRUE');
    expect(schema).toContain('ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE');
    expect(paste).toContain('ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE');
    expect(paste).not.toMatch(/service_role_key|eyJ/);

    const attestationSql = readFileSync(path.join(root, 'lib/supabase/lo-attestation.sql'), 'utf8');
    for (const line of [
      'ADD COLUMN IF NOT EXISTS company_attested_at TIMESTAMP WITH TIME ZONE',
      'ADD COLUMN IF NOT EXISTS company_attestation_text TEXT',
      'NEW.company_attested_at := NULL',
      'NEW.company_attested_at := OLD.company_attested_at',
      'NEW.company_attestation_text := OLD.company_attestation_text',
      'NEW.company_attestation_text := NULL',
      'NEW.published := FALSE',
    ]) {
      expect(schema).toContain(line);
      expect(attestationSql).toContain(line);
    }
    expect(attestationSql).not.toMatch(/service_role_key|eyJ/);
    const wording = readFileSync(path.join(root, 'lib/lo/attestation.ts'), 'utf8');
    expect(wording.match(/employing company has approved/g)).toHaveLength(1);
    expect(readFileSync(path.join(root, 'components/lo/LoEditor.tsx'), 'utf8')).not.toContain(
      'employing company has approved',
    );
  });

  it('clears a stored attestation when company or licensing fields change', async () => {
    const attested = draft({
      published: true,
      company_attested_at: '2026-11-30T00:00:00.000Z',
      company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
    });
    const untouched = memoryStore({ ...attested }, readyPicks);
    const same = await saveLoDraft(
      'user-1',
      {
        phone: '512-555-0199',
        company_attested_at: '1999-01-01T00:00:00.000Z',
        company_attestation_text: 'forged',
        published: false,
      },
      untouched.store,
    );
    expect(same.status).toBe(200);
    if (!same.body.ok) throw new Error('expected save');
    expect(same.body.attestationCleared).toBe(false);
    expect(untouched.saved()?.published).toBe(true);
    expect(untouched.saved()?.company_attestation_text).toBe(COMPANY_APPROVAL_ATTESTATION);
    expect(untouched.saved()?.company_attested_at).toBe('2026-11-30T00:00:00.000Z');

    for (const patch of [
      { company_legal_name: 'Other Mortgage LLC' },
      { company_dba: 'Other Loans' },
      { company_nmls_id: '0000099' },
      { licensed_states: ['TX', 'CO'] },
    ]) {
      const memory = memoryStore({ ...attested }, readyPicks);
      const saved = await saveLoDraft('user-1', patch, memory.store);
      expect(saved.status).toBe(200);
      if (!saved.body.ok) throw new Error('expected save');
      expect(saved.body.attestationCleared).toBe(true);
      expect(memory.saved()?.published).toBe(false);
      expect(memory.saved()?.company_attested_at).toBeNull();
      expect(memory.saved()?.company_attestation_text).toBeNull();
    }

    const reordered = memoryStore({ ...attested }, readyPicks);
    const order = await saveLoDraft('user-1', { licensed_states: ['TX'] }, reordered.store);
    expect(order.status).toBe(200);
    if (!order.body.ok) throw new Error('expected save');
    expect(order.body.attestationCleared).toBe(false);
    expect(reordered.saved()?.published).toBe(true);
    expect(companyLicensingChanged(attested, { company_legal_name: ' Fictional Harbor Mortgage LLC ' })).toBe(false);
    expect(companyLicensingChanged(attested, { company_dba: null })).toBe(false);
    expect(companyLicensingChanged(attested, { licensed_states: ['TX'] })).toBe(false);
  });
});

describe('editor shell, preview tray, and sample plan', () => {
  const sixPicks = [
    { slug: 'affordability', sortOrder: 0 },
    { slug: 'mortgage-cost', sortOrder: 1 },
    { slug: 'refinance', sortOrder: 2 },
    { slug: 'rent-vs-buy', sortOrder: 3 },
    { slug: 'fha', sortOrder: 4 },
    { slug: 'va', sortOrder: 5 },
  ];

  it('uses the public tab tray for more than four calculators, including the editor hint', () => {
    const html = renderToStaticMarkup(<LoCalculatorWorkspace picks={sixPicks} initialSlug="fha" editorHint />);
    expect(html).toContain('More calculators (2)');
    expect(html).toContain('More (');
    expect(html).toContain('from More');
    expect(html).toContain('Your first 4 picks show as tabs, with Affordability always first.');
    expect(html).toContain('On a phone, only Affordability and the active calculator show.');

    const few = renderToStaticMarkup(
      <LoCalculatorWorkspace picks={sixPicks.slice(0, 3)} editorHint />,
    );
    expect(few).not.toContain('More calculators');
    expect(few).not.toContain('from More');
    expect(few).not.toContain('Your first 4 picks');

    const frame = readFileSync(path.join(root, 'components/lo/editor/PreviewFrame.tsx'), 'utf8');
    const preview = readFileSync(path.join(root, 'components/lo/editor/LoLivePreview.tsx'), 'utf8');
    expect(frame).toContain('editorHint');
    expect(frame).toContain('<LoPageView');
    expect(preview).toContain('/lo/preview-frame');
    expect(preview).toContain('Desktop');
    expect(preview).toContain('Mobile');
  });

  it('shows the job title and replaces the house tile when a logo is saved', () => {
    const saved = editorFormFromProfile(
      draft({ title: 'Senior Loan Officer', logo_url: 'https://example.com/logo.png' }),
      [{ calculator_slug: 'affordability', sort_order: 0 }],
    );
    const profile = editorPreviewProfile(saved, draft({ title: 'Senior Loan Officer', logo_url: 'https://example.com/logo.png' }));
    expect(profile.title).toBe('Senior Loan Officer');
    expect(profile.logoUrl).toBe('https://example.com/logo.png');
    const html = renderToStaticMarkup(
      <ThemeProvider theme={createDettTheme({ primary: profile.primaryColor })}>
        <ProfileHeader profile={profile} />
      </ThemeProvider>,
    );
    expect(html).toContain('Senior Loan Officer');
    expect(html).toContain('https://example.com/logo.png');
    expect(html).not.toContain('M3 11 12 4l9 7v9H3z');

    const plain = editorPreviewProfile(
      editorFormFromProfile(draft(), [{ calculator_slug: 'affordability', sort_order: 0 }]),
      draft(),
    );
    const fallback = renderToStaticMarkup(
      <ThemeProvider theme={createDettTheme({ primary: plain.primaryColor })}>
        <ProfileHeader profile={plain} />
      </ThemeProvider>,
    );
    expect(fallback).toContain('Loan Officer');
    expect(fallback).toContain('M3 11 12 4l9 7v9H3z');
  });

  it('keeps locked plan math and accepts only real image bytes', () => {
    expect(planDueToday({ billing: 'monthly', addon: 'none', pickCount: 4, removeBranding: false })).toEqual({
      subscription: 5,
      total: 5,
      addonsMonthly: 0,
    });
    expect(planDueToday({ billing: 'annual', addon: 'all', pickCount: 8, removeBranding: true })).toMatchObject({
      subscription: 54 + 3 + 20,
      total: 54 + 3 + 20,
    });
    expect(suggestCalculatorAddon(6)).toBe('each');
    expect(suggestCalculatorAddon(7)).toBe('all');
    expect(suggestCalculatorAddon(4)).toBe('none');

    const body = editorFormToBody(
      editorFormFromProfile(draft({ title: '  Branch Manager  ', logo_url: 'https://cdn.example/logo.webp' }), []),
    );
    expect(body.title).toBe('Branch Manager');
    expect(body.logo_url).toBe('https://cdn.example/logo.webp');
    const blank = draftPatchFromBody({ title: '   ', logo_url: '' });
    expect(blank.ok && blank.patch.title).toBe('Loan Officer');
    expect(blank.ok && blank.patch.logo_url).toBeNull();

    expect(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0x00]))).toBe('image/jpeg');
    expect(sniffImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(sniffImageType(new TextEncoder().encode('<svg></svg>'))).toBeNull();

    const sql = readFileSync(path.join(root, 'lib/supabase/lo-assets.sql'), 'utf8');
    expect(sql).toContain('logo_url');
    expect(sql).toContain("DEFAULT 'Loan Officer'");
    expect(sql).toContain('lo-assets');
    expect(sql).toContain('Public read lo assets');
    expect(readFileSync(path.join(root, 'lib/supabase/schema.sql'), 'utf8')).toContain('lo-assets');
  });
});

describe('plan page on the free plan', () => {
  it('shows $0, no billing period, no add-on choices, and a way back to the dashboard', () => {
    const html = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ subscription_status: null })}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable
        checkoutNotice={null}
        initialStep="plan"
      />,
    );
    expect(html).toContain('Solo Originator');
    expect(html).not.toContain('Dett.io LO page');
    expect(html).toContain('$0.00');
    expect(html).not.toContain('Annual');
    expect(html).not.toContain('$5.00');
    expect(html).not.toContain('No extras');
    expect(html).toContain('Upgrade to Solo Originator');
    expect(html).toContain('Back to dashboard');
    expect(html).not.toContain('charged to your card');
    // Both plans word the branding line the same way.
    expect(html).toContain('&quot;Powered by Dett.io&quot; footer link (always on)');
    expect(html).toContain('&quot;Powered by Dett.io&quot; footer link (remove for $20/mo)');
  });
});

describe('editing a live page', () => {
  function render(published: boolean) {
    return renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ published })}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable={false}
        checkoutNotice={null}
        initialStep="preview"
      />,
    );
  }

  it('says saves go live and drops the not-found line once published', () => {
    const html = render(true);
    expect(html).toContain('Save changes');
    expect(html).not.toContain('Save draft');
    expect(html).not.toContain('Visitors see a not-found page until you publish');
    expect(html).toContain('each save updates it right away');
  });

  it('keeps the draft wording before the first publish', () => {
    const html = render(false);
    expect(html).toContain('Save draft');
    expect(html).toContain('Visitors see a not-found page until you publish');
  });
});
