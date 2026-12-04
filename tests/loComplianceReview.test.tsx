/**
 * Acceptance checks from the December 2026 compliance review (Section C),
 * adapted to Mark's decisions: no per-state or monthly NMLS checks (the LO
 * attests), no paid agent mode, and the Realtor block stays on flyers.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ApplyNotice } from '../components/lo/ApplyNotice';
import { LoComplianceFooter } from '../components/lo/LoComplianceFooter';
import { LoEditor } from '../components/lo/LoEditor';
import { COMPANY_APPROVAL_ATTESTATION, companyLicensingChanged } from '../lib/lo/attestation';
import { saveLoDraft, type ClaimStore } from '../lib/lo/auth/claim';
import type { LoDraftProfile } from '../lib/lo/auth/slugClaim';
import { FLYER_PAYMENT_FIGURES } from '../lib/lo/compliance';
import { toPublicLoProfile } from '../lib/lo/display';
import {
  AUTO_RENEWAL_AGREE_LABEL,
  BRANDING_ADDON_SUBLINE,
  CREDIT_POLICY_SENTENCE,
  FLYER_PRICE_SENTENCE,
  autoRenewalTerms,
} from '../lib/lo/editorPlan';
import { FLYER_RESPA_ATTESTATION } from '../lib/lo/flyer';
import {
  APPLY_NOTICE,
  PREAPPROVAL_LABEL_OPTIONS,
  PREAPPROVAL_NOTICE_LEAD,
  applyLinkNote,
  parsePreapprovalLabel,
  preapprovalLabelText,
  preapprovalNotice,
} from '../lib/lo/preapprovalLabel';
import { isLoProfilePublishable, loProfilePublishChecklist, newYorkBlocked, type LoCalculatorPick } from '../lib/lo/profile';
import { compactStateFooter, licensedInSentence } from '../lib/lo/stateFooter';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const picks: LoCalculatorPick[] = [{ calculator_slug: 'affordability', sort_order: 0 }];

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
    preapproval_url: 'https://apply.example.com/casey',
    primary_color: '#196bc0',
    licensed_states: ['TX'],
    state_disclosures: {},
    state_license_info: { TX: { license_type: 'mortgage_company' } },
    equal_housing_variant: 'opportunity',
    nmls_manually_verified: true,
    published: false,
    billing_exempt: false,
    subscription_status: null,
    company_attested_at: null,
    company_attestation_text: null,
    free_calculator_slug: 'affordability',
    free_plan_chosen: false,
    temporary_authority_states: [],
    nmls_verified_id: null,
    nmls_check_result: null,
    nmls_checked_at: null,
    company_domain: 'example.com',
    ny_dfs_lo_confirmed_at: null,
    ...overrides,
  };
}

function memoryStore(owned: LoDraftProfile) {
  let profile = owned;
  const store = {
    async ownedProfile() {
      return profile;
    },
    async slugTaken() {
      return new Set<string>();
    },
    async createProfile() {
      throw new Error('unused');
    },
    async ensureAffordabilityPick() {},
    async updateProfile(_id: string, _userId: string, patch: Partial<LoDraftProfile>) {
      profile = { ...profile, ...patch };
      return profile;
    },
    async loadPicks() {
      return picks;
    },
    async replacePicks() {},
    async clearCompanyAttestation() {
      profile = { ...profile, published: false, company_attested_at: null, company_attestation_text: null };
      return profile;
    },
  } as unknown as ClaimStore;
  return { store, saved: () => profile };
}

function publicProfile(overrides: Partial<LoDraftProfile> = {}) {
  return toPublicLoProfile({
    ...draft({ published: true, company_attested_at: '2026-12-01T00:00:00.000Z', company_attestation_text: COMPANY_APPROVAL_ATTESTATION }),
    ...overrides,
  } as unknown as Parameters<typeof toPublicLoProfile>[0]);
}

const textOf = (html: string) => html.replace(/<style[^>]*>.*?<\/style>/g, '').replace(/<[^>]+>/g, '');

describe('flyers', () => {
  it('prints no payment or rate figures and keeps the Realtor block', () => {
    expect(FLYER_PAYMENT_FIGURES).toBe(false);
    const print = read('components/lo/flyer/FlyerPrintSheet.tsx');
    expect(print).toContain('const paymentFigures: boolean = FLYER_PAYMENT_FIGURES');
    expect(print).toContain('data-flyer-qr');
    const live = read('components/lo/flyer/FlyerLivePage.tsx');
    expect(live).toContain('useState(FLYER_PAYMENT_FIGURES)');
    expect(live).toContain('data-flyer-figures-waiting');
  });

  it('drops the false split attestation', () => {
    expect(FLYER_RESPA_ATTESTATION).not.toMatch(/split|proportion/i);
    expect(FLYER_RESPA_ATTESTATION).toContain('Nothing about this flyer is tied to referrals.');
  });
});

describe('apply button', () => {
  it('only offers fixed labels with no banned words, and refuses free text', () => {
    for (const option of PREAPPROVAL_LABEL_OPTIONS) {
      expect(option.text.replace('pre-approved', '')).not.toMatch(/immediate|instant|guarantee|approved|no credit check|lowest/i);
    }
    expect(parsePreapprovalLabel('Get instantly approved!').ok).toBe(false);
    expect(parsePreapprovalLabel('Apply now')).toEqual({ ok: true, value: 'apply_now' });
    expect(preapprovalLabelText('apply_with_company', 'Harbor Home Loans')).toBe('Apply with Harbor Home Loans');
  });

  it('shows the long notice for approval wording, 14pt in Virginia', () => {
    expect(preapprovalNotice('start_application', ['VA']).text).toBe(APPLY_NOTICE);
    const tx = preapprovalNotice('get_preapproved', ['TX']);
    expect(tx.lead).toBe(PREAPPROVAL_NOTICE_LEAD);
    expect(tx.large).toBe(false);
    expect(preapprovalNotice('get_prequalified', ['TX', 'VA']).large).toBe(true);
    const html = renderToStaticMarkup(
      <ApplyNotice
        apply={{ url: 'https://x.example', label: 'Get pre-approved', notice: preapprovalNotice('get_preapproved', ['VA']), linkNote: 'Opens on X.' }}
      />,
    );
    expect(html).toContain('data-apply-notice-lead');
    expect(html).toContain('THIS IS NOT A LOAN APPROVAL.');
  });

  it('says where the link opens, and that the visitor is leaving in Nevada', () => {
    const base = { companyLegalName: 'Fictional Harbor Mortgage LLC', loName: 'Casey Demo' };
    expect(applyLinkNote({ ...base, url: 'https://apply.example.com/x', companyDomain: 'example.com' })).toBe(
      "Opens on Fictional Harbor Mortgage LLC's site.",
    );
    expect(applyLinkNote({ ...base, url: 'https://forms.other.test/x', companyDomain: 'example.com' })).toBe(
      'Opens a site chosen by Casey Demo.',
    );
    expect(applyLinkNote({ ...base, url: 'https://pos.vendor.test/x', companyDomain: 'example.com', allowedHosts: ['vendor.test'] })).toBe(
      "Opens on Fictional Harbor Mortgage LLC's site.",
    );
    expect(applyLinkNote({ ...base, url: 'https://evil-example.com/x', companyDomain: 'example.com' })).toContain('chosen by');
    expect(applyLinkNote({ ...base, url: 'https://apply.example.com', companyDomain: 'example.com', leavingSiteNotice: true })).toMatch(
      /^You are leaving this page\. /,
    );
  });
});

describe('verification wording', () => {
  it('never says NMLS-approved or NMLS approval on public copy', () => {
    for (const file of ['app/for-loan-officers/page.tsx', 'lib/lo/editorPlan.ts', 'components/lo/editor/PlanStep.tsx']) {
      expect(read(file), file).not.toMatch(/NMLS-approved|NMLS approval/);
    }
    expect(read('components/lo/ProfileHeader.tsx')).toContain('Serves borrowers in');
  });
});

describe('states and publishing', () => {
  const attested = {
    company_attested_at: '2026-12-01T00:00:00.000Z',
    company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
  };

  it('publishes every selected state once its details are filled, with no per-state admin check', () => {
    const fields = { ...draft({ licensed_states: ['TX', 'FL'], published: true }), ...attested, state_disclosures: {} };
    const ready = { ...fields, state_disclosures: { TX: 'x', FL: 'y' } };
    expect(isLoProfilePublishable(ready as never, picks)).toBe(true);
    expect(loProfilePublishChecklist(ready as never, picks).map((item) => item.id)).not.toContain('states_verified');
    const view = publicProfile({ licensed_states: ['TX', 'FL'] });
    expect(view?.licensedStates).toEqual(['TX', 'FL']);
  });

  it('removes Select all from the state picker', () => {
    const html = renderToStaticMarkup(<LoEditor initialProfile={draft()} initialPicks={picks} checkoutAvailable={false} checkoutNotice={null} />);
    expect(html).not.toContain('Select all');
    expect(html).not.toContain('Waiting for Dett.io to check NMLS');
  });
});

describe('New York', () => {
  it('needs the LO to confirm the DFS website authorization before publishing with New York', async () => {
    const memory = memoryStore(draft());
    const saved = await saveLoDraft('user-1', { licensed_states: ['TX', 'NY'], state_license_info: { TX: { license_type: 'mortgage_company' }, NY: { license_type: 'broker' } } }, memory.store);
    expect(saved.status).toBe(200);
    expect(newYorkBlocked({ licensed_states: ['NY'], ny_dfs_lo_confirmed_at: null })).toBe(true);
    const ny = { ...memory.saved(), published: true, ...attested() };
    expect(isLoProfilePublishable(ny as never, picks)).toBe(false);
    const confirmed = await saveLoDraft('user-1', { ny_dfs_confirm: true }, memory.store);
    expect(confirmed.status).toBe(200);
    expect(memory.saved().ny_dfs_lo_confirmed_at).toMatch(/^\d{4}-/);
    expect(newYorkBlocked({ licensed_states: ['NY'], ny_dfs_lo_confirmed_at: memory.saved().ny_dfs_lo_confirmed_at })).toBe(false);
    const html = renderToStaticMarkup(
      <LoEditor initialProfile={draft({ licensed_states: ['TX', 'NY'] })} initialPicks={picks} checkoutAvailable={false} checkoutNotice={null} />,
    );
    expect(html).toContain('data-new-york-block');
  });
});

function attested() {
  return { company_attested_at: '2026-12-01T00:00:00.000Z', company_attestation_text: COMPANY_APPROVAL_ATTESTATION };
}

describe('attestation', () => {
  it('covers keeping details current and resets on every licensing field', () => {
    expect(COMPANY_APPROVAL_ATTESTATION).toContain('I will keep my licenses, states and company details on this page matching my NMLS record');
    const previous = draft();
    for (const patch of [
      { preapproval_url: 'https://other.example.com' },
      { preapproval_label: 'get_preapproved' },
      { equal_housing_variant: 'lender' as const },
      { address: '1 New Road, Austin, TX 78701' },
      { phone: '512-555-0111' },
      { company_domain: 'other.example' },
      { state_license_info: { TX: { license_type: 'mortgage_banker' } } },
      { temporary_authority_states: ['TX'] },
    ]) {
      expect(companyLicensingChanged(previous, patch), JSON.stringify(patch)).toBe(true);
    }
    expect(companyLicensingChanged(previous, { tagline: 'New' } as never)).toBe(false);
  });
});

describe('footer', () => {
  it('uses the Virginia NMLS format and links the company NMLS ID', () => {
    const view = publicProfile({ licensed_states: ['VA'], state_license_info: {} });
    const html = renderToStaticMarkup(<LoComplianceFooter profile={view!} />);
    expect(textOf(html)).toContain('NMLS ID # 0000002 (www.nmlsconsumeraccess.org)');
    expect(html).toContain('href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/0000002"');
    expect(html).toContain('data-company-contact');
  });

  it('keeps states with their own wording out of the licensed-in sentence', () => {
    const footer = compactStateFooter(
      { ...draft(), state_license_info: { TX: { license_type: 'mortgage_company' }, CA: { license_type: 'crmla' } } },
      ['TX', 'CA'],
    );
    expect(footer?.licensedIn).toEqual(['Texas']);
    expect(licensedInSentence('Casey Demo', footer!.licensedIn)).toBe('Casey Demo is licensed in Texas.');
  });

  it('needs only the NMLS ID in New Hampshire', () => {
    const footer = compactStateFooter({ ...draft(), state_license_info: {} }, ['NH']);
    expect(footer?.licensedIn).toEqual(['New Hampshire']);
  });
});

describe('pricing and checkout', () => {
  it('states flyer pricing, the branding line, and auto-renewal terms', () => {
    expect(FLYER_PRICE_SENTENCE).toContain('packs of 10 for $20');
    expect(BRANDING_ADDON_SUBLINE).toContain('Dett.io is not a lender.');
    expect(CREDIT_POLICY_SENTENCE).toBe('Credits do not expire. Unused credits are refunded when you delete your account.');
    expect(autoRenewalTerms('monthly', 25)).toContain('$25/mo until you cancel');
    expect(autoRenewalTerms('annual', 54)).toContain('every year at $54');
  });

  it('keeps checkout off until the renewal box is checked, on the page and the server', () => {
    const html = renderToStaticMarkup(
      <LoEditor initialProfile={draft()} initialPicks={picks} checkoutAvailable checkoutNotice="cancel" initialStep="plan" />,
    );
    expect(html).toContain(AUTO_RENEWAL_AGREE_LABEL);
    const box = html.slice(html.indexOf('data-auto-renewal'), html.indexOf(AUTO_RENEWAL_AGREE_LABEL));
    expect(box).toContain('type="checkbox"');
    expect(box).not.toContain('checked=""');
    const upgrade = html.slice(html.lastIndexOf('<button', html.indexOf('Upgrade with Stripe')), html.indexOf('Upgrade with Stripe'));
    expect(upgrade).toContain('disabled');
    expect(read('app/api/stripe/checkout/route.ts')).toContain('body.auto_renewal_agreed !== true');
  });
});
