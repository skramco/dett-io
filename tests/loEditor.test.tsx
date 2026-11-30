import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LoEditor } from '../components/lo/LoEditor';
import { saveLoDraft, setLoPublished, type ClaimStore } from '../lib/lo/auth/claim';
import { draftPatchFromBody, type LoDraftProfile } from '../lib/lo/auth/slugClaim';
import { EMBED_CALCULATOR_SLUGS } from '../lib/embed/catalog';
import {
  draftSaveFromBody,
  editorFormFromProfile,
  editorFormToBody,
  editorPicksFromList,
  moveCalculatorSlug,
  planCalculatorPickWrites,
  publishFieldsFromEditor,
  toggleCalculatorSlug,
  type LoEditorForm,
} from '../lib/lo/editor';
import {
  isLoProfilePublishable,
  isLoProfileReadyToPublish,
  loProfilePublishChecklist,
  type LoCalculatorPick,
} from '../lib/lo/profile';
import { US_LICENSE_STATES } from '../lib/lo/states';
import { locations } from '../lib/locations/locationData';
import { brandColorTokens } from '../lib/theme/contrast';

const root = path.join(__dirname, '..');

function draft(overrides: Partial<LoDraftProfile> = {}): LoDraftProfile {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    slug: 'casey-demo',
    full_name: 'Casey Demo',
    photo_url: null,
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
    async setPublished(_id, _userId, published) {
      if (!profile) return null;
      profile = { ...profile, published };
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

describe('verify then publish', () => {
  const form: LoEditorForm = editorFormFromProfile(draft(), readyPicks);

  it('keeps Publish off until verification and the checklist pass', async () => {
    const pending = draft({ nmls_manually_verified: false });
    const fields = publishFieldsFromEditor(editorFormFromProfile(pending, readyPicks), {
      nmls_manually_verified: false,
      published: false,
      billing_exempt: pending.billing_exempt,
      subscription_status: pending.subscription_status,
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
    const published = await setLoPublished('user-1', { published: true }, memory.store);
    expect(published.status).toBe(200);
    expect(memory.saved()?.published).toBe(true);
    expect(
      isLoProfilePublishable(
        {
          ...publishFieldsFromEditor(form, {
            nmls_manually_verified: true,
            published: true,
            billing_exempt: false,
            subscription_status: 'active',
          }),
        },
        readyPicks,
      ),
    ).toBe(true);

    const hidden = await setLoPublished('user-1', { published: false }, memory.store);
    expect(hidden.status).toBe(200);
    expect(memory.saved()?.published).toBe(false);
    expect(memory.saved()?.nmls_manually_verified).toBe(true);

    const lapsed = await setLoPublished(
      'user-1',
      { published: true },
      memoryStore(draft({ subscription_status: 'canceled' }), readyPicks).store,
    );
    expect(lapsed.status).toBe(400);
    if (lapsed.body.ok) throw new Error('expected publish to stay off');
    expect(lapsed.body.error).toMatch(/subscription/i);

    const unpaid = await setLoPublished(
      'user-1',
      { published: true },
      memoryStore(draft({ subscription_status: null }), readyPicks).store,
    );
    expect(unpaid.status).toBe(400);

    const sample = memoryStore(draft({ billing_exempt: true, subscription_status: null }), readyPicks);
    const samplePublished = await setLoPublished('user-1', { published: true }, sample.store);
    expect(samplePublished.status).toBe(200);
    expect(sample.saved()?.published).toBe(true);
  });

  it('does not let the editor body set verification or publish', () => {
    const body = editorFormToBody(form);
    expect(body).not.toHaveProperty('nmls_manually_verified');
    expect(body).not.toHaveProperty('published');
    expect(body.calculators).toEqual(['affordability', 'refinance']);
    const tokens = brandColorTokens('#F2B705');
    expect(tokens.on).not.toBe('#ffffff');
    expect(tokens.text).not.toBe('#f2b705');
  });

  it('renders the pending badge, locked Affordability, and a disabled Publish action', () => {
    const html = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ nmls_manually_verified: false, full_name: null, phone: null })}
        initialPicks={[{ calculator_slug: 'affordability', sort_order: 0 }]}
        checkoutAvailable={false}
        checkoutNotice={null}
      />,
    );
    expect(html).toContain('NMLS pending review');
    expect(html).toContain('Affordability');
    expect(html).toContain('locked first');
    expect(html).toContain('Publish checklist');
    expect(html).toContain('Save draft');
    expect(html).toContain('disabled=""');
    expect(html.toLowerCase()).not.toContain('guaranteed');
    expect(html.toLowerCase()).not.toContain('you are approved');
    expect(html.toLowerCase()).not.toContain('will close');
    expect(html).toContain('Checkout opens after NMLS review is verified');
    expect(html).not.toContain('Continue to Stripe');
  });

  it('offers hosted checkout and keeps card fields off the page', () => {
    const html = renderToStaticMarkup(
      <LoEditor
        initialProfile={draft({ subscription_status: null })}
        initialPicks={readyPicks}
        checkoutAvailable
        checkoutNotice="cancel"
      />,
    );
    expect(html).toContain('Continue to Stripe');
    expect(html).toContain('Payment details are entered on Stripe');
    expect(html).toContain('Checkout was canceled');
    expect(html.toLowerCase()).not.toContain('card number');
    expect(html.toLowerCase()).not.toContain('cvc');
    expect(html.toLowerCase()).not.toContain('cvv');
    expect(html).not.toContain('CardElement');
    const publish = html.indexOf('>Publish<');
    const button = html.slice(Math.max(0, publish - 180), publish);
    expect(button).toContain('disabled');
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
  });
});
