import { TEXAS_SML_NOTICE } from '../lib/lo/stateDisclosureRules';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  companyDisplayName,
  emailMailtoHref,
  isLoSlug,
  nameInitials,
  nmlsConsumerAccessUrl,
  phoneTelHref,
  safeHttpUrl,
  toOwnerPreviewProfile,
  toPublicLoProfile,
  type LoProfileHeaderSource,
} from '../lib/lo/display';
import { calculatorLayoutMode } from '../lib/lo/layoutMode';
import { fetchOwnerLoProfile, fetchPublishableLoProfile, type LoProfileRow } from '../lib/lo/loadProfile';
import { resolveLoPageKind } from '../lib/lo/previewAccess';

const root = path.join(__dirname, '..');

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function profile(overrides: Partial<LoProfileHeaderSource> = {}): LoProfileHeaderSource {
  return {
    nmls_manually_verified: true,
    published: true,
    billing_exempt: true,
    subscription_status: null,
    full_name: 'Casey Rivera',
    photo_url: null,
    tagline: 'Sample loan officer page. Not a real originator.',
    individual_nmls_id: '0000001',
    company_legal_name: 'Fictional Harbor Mortgage LLC',
    company_dba: 'Harbor Home Loans',
    company_nmls_id: '0000002',
    phone: '512-555-0199',
    email: 'casey.rivera@example.com',
    preapproval_url: 'https://example.com/preapproval/casey-rivera',
    primary_color: '#196bc0',
    licensed_states: ['TX', 'CO'],
    address: '100 Sample Street, Suite 200, Austin, TX 78701',
    state_disclosures: { TX: 'Sample Texas line.', CO: 'Sample Colorado line.' },
    state_license_info: { TX: { license_type: 'mortgage_company' } },
    equal_housing_variant: 'opportunity',
    ...overrides,
  };
}

function row(overrides: Partial<LoProfileRow> = {}): LoProfileRow {
  const source = profile();
  return {
    id: '11111111-1111-4111-8111-111111111111',
    created_at: '2026-11-30T00:00:00.000Z',
    updated_at: '2026-11-30T00:00:00.000Z',
    slug: 'casey-rivera',
    full_name: source.full_name,
    photo_url: source.photo_url,
    title: 'Loan Officer',
    logo_url: null,
    tagline: source.tagline,
    individual_nmls_id: source.individual_nmls_id,
    company_legal_name: source.company_legal_name,
    company_dba: source.company_dba,
    company_nmls_id: source.company_nmls_id,
    address: '100 Sample Street, Suite 200, Austin, TX 78701',
    phone: source.phone,
    email: source.email,
    preapproval_url: source.preapproval_url,
    primary_color: source.primary_color,
    licensed_states: [...(source.licensed_states ?? [])],
    state_disclosures: { TX: 'Sample Texas line.', CO: 'Sample Colorado line.' },
    state_license_info: { TX: { license_type: 'mortgage_company' } },
    equal_housing_variant: 'opportunity',
    nmls_manually_verified: source.nmls_manually_verified,
    published: source.published,
    billing_exempt: source.billing_exempt,
    subscription_status: source.subscription_status,
    hide_powered_by: false,
    company_attested_at: null,
    company_attestation_text: null,
    free_calculator_slug: 'affordability',
    free_plan_chosen: false,
    preapproval_label: null,
    temporary_authority_states: [],
    nmls_verified_id: null,
    nmls_check_result: null,
    nmls_checked_at: null,
    nmls_verified_at: null,
    owner_user_id: null,
    ...overrides,
  };
}

describe('loan officer page display', () => {
  it('builds the public header from the seeded profile fields', () => {
    const view = toPublicLoProfile(profile());
    expect(view).toMatchObject({
      fullName: 'Casey Rivera',
      initials: 'CR',
      photoUrl: null,
      companyLine: 'Fictional Harbor Mortgage LLC, DBA Harbor Home Loans',
      companyLegalName: 'Fictional Harbor Mortgage LLC',
      tagline: 'Sample loan officer page. Not a real originator.',
      nmlsId: '0000001',
      nmlsUrl: 'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/0000001',
      companyNmlsId: '0000002',
      companyNmlsUrl: 'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/0000002',
      licensedStates: ['TX', 'CO'],
      address: '100 Sample Street, Suite 200, Austin, TX 78701',
      equalHousingVariant: 'opportunity',
      // Generated from the state rules; stored text is only a fallback.
      stateDisclosureLines: [
        {
          code: 'TX',
          text: 'Fictional Harbor Mortgage LLC, DBA Harbor Home Loans (NMLS ID #0000002). Casey Rivera (NMLS ID #0000001), licensed in Texas.',
        },
        {
          code: 'CO',
          text: 'Fictional Harbor Mortgage LLC, DBA Harbor Home Loans (NMLS ID #0000002). Regulated by the Division of Real Estate. Casey Rivera (NMLS ID #0000001). Phone: 512-555-0199.',
        },
      ],
      stateFooter: {
        name: 'Casey Rivera',
        licensedIn: ['Texas'],
        temporaryIn: [],
        contact: ['Fictional Harbor Mortgage LLC, d/b/a Harbor Home Loans, 100 Sample Street, Suite 200, Austin, TX 78701, 512-555-0199.'],
      },
      companyContactLine: 'Fictional Harbor Mortgage LLC, d/b/a Harbor Home Loans, 100 Sample Street, Suite 200, Austin, TX 78701, 512-555-0199.',
      texasNotice: TEXAS_SML_NOTICE,
      phone: '512-555-0199',
      phoneHref: 'tel:5125550199',
      email: 'casey.rivera@example.com',
      emailHref: 'mailto:casey.rivera@example.com',
      preapprovalUrl: 'https://example.com/preapproval/casey-rivera',
      primaryColor: '#196bc0',
    });
    expect(view?.licensedStates).not.toContain('CA');
  });

  it('omits a DBA, email, and pre-approval link when they are not set', () => {
    const view = toPublicLoProfile(
      profile({
        company_dba: null,
        email: null,
        preapproval_url: null,
        photo_url: null,
        tagline: '  ',
      }),
    );
    expect(view?.companyLine).toBe('Fictional Harbor Mortgage LLC');
    expect(view?.emailHref).toBeNull();
    expect(view?.preapprovalUrl).toBeNull();
    expect(view?.tagline).toBeNull();
    expect(view?.photoUrl).toBeNull();
    expect(nameInitials('Casey')).toBe('CA');
  });

  it('keeps the NMLS id as entered and only allows http links', () => {
    expect(nmlsConsumerAccessUrl('0000001')).toBe(
      'https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/0000001',
    );
    expect(companyDisplayName('Fictional Cedar Lending LLC', null)).toBe('Fictional Cedar Lending LLC');
    expect(phoneTelHref('512-555-0199')).toBe('tel:5125550199');
    expect(emailMailtoHref('not an email')).toBeNull();
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('https://example.com/photo.jpg')).toBe('https://example.com/photo.jpg');
    expect(isLoSlug('casey-rivera')).toBe(true);
    expect(isLoSlug('jordan-hale-draft')).toBe(true);
    expect(isLoSlug('../admin')).toBe(false);
    expect(isLoSlug('Casey-Rivera')).toBe(false);
  });

  it('drops unverified, incomplete, and unknown slugs', async () => {
    const fetchRow = vi.fn(async (slug: string) => ({ data: row({ slug }), error: null }));
    await expect(fetchPublishableLoProfile('casey-rivera', fetchRow)).resolves.toMatchObject({
      slug: 'casey-rivera',
      individual_nmls_id: '0000001',
    });

    const hidden = vi.fn(async () => ({ data: null, error: null }));
    await expect(fetchPublishableLoProfile('jordan-hale-draft', hidden)).resolves.toBeNull();

    const unverified = vi.fn(async () => ({
      data: row({ slug: 'jordan-hale-draft', nmls_manually_verified: false, phone: null }),
      error: null,
    }));
    await expect(fetchPublishableLoProfile('jordan-hale-draft', unverified)).resolves.toBeNull();

    const incomplete = vi.fn(async () => ({
      data: row({ phone: null, licensed_states: ['TX', 'CA'] }),
      error: null,
    }));
    await expect(fetchPublishableLoProfile('casey-rivera', incomplete)).resolves.toBeNull();

    const unpublished = vi.fn(async () => ({
      data: row({ published: false }),
      error: null,
    }));
    await expect(fetchPublishableLoProfile('casey-rivera', unpublished)).resolves.toBeNull();
    expect(toPublicLoProfile(profile({ published: false }))).toBeNull();

    const lapsed = vi.fn(async () => ({
      data: row({
        slug: 'paid-lo',
        billing_exempt: false,
        subscription_status: 'past_due',
        owner_user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      }),
      error: null,
    }));
    // A paid plan that ended takes the page private until the LO resubscribes or picks the free plan.
    await expect(fetchPublishableLoProfile('paid-lo', lapsed)).resolves.toBeNull();
    expect(toPublicLoProfile(profile({ billing_exempt: false, subscription_status: 'canceled' }))).toBeNull();
    const downgraded = toPublicLoProfile(
      profile({ billing_exempt: false, subscription_status: 'canceled', free_plan_chosen: true }),
    );
    expect(downgraded).toMatchObject({ plan: 'free', canShare: false, showPoweredBy: true });
    const freePage = toPublicLoProfile(profile({ billing_exempt: false, subscription_status: null }));
    expect(freePage).toMatchObject({ plan: 'free', canShare: false, showPoweredBy: true });
    const paidPage = toPublicLoProfile(profile({ billing_exempt: false, subscription_status: 'active' }));
    expect(paidPage).toMatchObject({ plan: 'paid', canShare: true });

    const active = vi.fn(async () => ({
      data: row({ slug: 'paid-lo', billing_exempt: false, subscription_status: 'active' }),
      error: null,
    }));
    await expect(fetchPublishableLoProfile('paid-lo', active)).resolves.toMatchObject({
      slug: 'paid-lo',
      subscription_status: 'active',
    });

    const skipped = vi.fn();
    await expect(fetchPublishableLoProfile('Casey Rivera', skipped)).resolves.toBeNull();
    expect(skipped).not.toHaveBeenCalled();

    const failed = vi.fn(async () => ({ data: null, error: { message: 'unavailable' } }));
    await expect(fetchPublishableLoProfile('casey-rivera', failed)).rejects.toThrow('unavailable');
  });
});

describe('loan officer route boundaries', () => {
  it('chooses embed mode before loan officer mode', () => {
    expect(calculatorLayoutMode(true, true)).toBe('embed');
    expect(calculatorLayoutMode(true, false)).toBe('embed');
    expect(calculatorLayoutMode(false, true)).toBe('lo');
    expect(calculatorLayoutMode(false, false)).toBe('site');
  });

  it('does not list /lo in the sitemap or add a public index', () => {
    expect(read('app/sitemap.ts')).not.toMatch(/\/lo(?:\/|\*|'|"|`)/);
    expect(existsSync(path.join(root, 'app/lo/page.tsx'))).toBe(false);
  });

  it('404s unknown profiles and marks the route noindex, nofollow', () => {
    const page = read('app/lo/[slug]/page.tsx');
    const layout = read('app/lo/[slug]/layout.tsx');
    const loader = read('lib/lo/loadLoPage.ts');
    expect(page).toContain('notFound()');
    expect(page).toContain('loadLoPageModel');
    expect(page).not.toContain('searchParams');
    expect(page).not.toContain('?preview');
    expect(page).not.toContain('preview=1');
    expect(loader).toContain('loadPublishableLoProfile');
    expect(loader.indexOf('loadPublishableLoProfile')).toBeLessThan(loader.indexOf('loadOwnerDraftLoProfile'));
    expect(loader).not.toContain('createServiceRoleClient');
    expect(page).toContain('index: false');
    expect(page).toContain('follow: false');
    expect(layout).toContain('index: false');
    expect(layout).toContain('follow: false');
  });

  it('renders loan officer calculators without site chrome or the embed chip', () => {
    const layout = read('components/mui/CalculatorLayout.tsx');
    const embedAt = layout.indexOf("if (layoutMode === 'embed')");
    const loAt = layout.indexOf("if (layoutMode === 'lo')");
    const siteAt = layout.indexOf('Standard (non-embed) layout');
    expect(embedAt).toBeGreaterThan(-1);
    expect(loAt).toBeGreaterThan(embedAt);
    expect(siteAt).toBeGreaterThan(loAt);

    const embedSection = layout.slice(embedAt, loAt);
    const loSection = layout.slice(loAt, siteAt);
    expect(embedSection).toContain('Powered by Dett.io');
    expect(loSection).toContain('<LoCalculatorFrame');
    expect(loSection).not.toContain('Powered by Dett.io');
    expect(loSection).not.toContain('<Header');
    expect(loSection).not.toContain('<Footer');
    expect(loSection).not.toContain('RelatedCalculators');
    expect(loSection).not.toContain('ClozableCTA');
    expect(loSection).not.toContain('EmbedThisCalculator');

    const frame = read('components/lo/LoCalculatorFrame.tsx');
    expect(frame).not.toContain('Powered by');
    expect(frame).not.toContain('RelatedCalculators');
    expect(frame).not.toContain('ClozableCTA');
    expect(frame).not.toContain('EmbedThisCalculator');
    expect(loSection).toContain('relocateKeyInsights');
    expect(embedSection).not.toContain('relocateKeyInsights');
    expect(layout.slice(siteAt)).not.toContain('relocateKeyInsights');
  });

  it('does not promise rates, approvals, or closing times', () => {
    const copy = [
      'components/lo/ProfileHeader.tsx',
      'components/lo/ContactActions.tsx',
      'components/lo/LoPageView.tsx',
      'components/lo/LoComplianceFooter.tsx',
      'components/lo/LoIllustrationLabel.tsx',
      'components/lo/LoCalculatorFrame.tsx',
      'lib/lo/compliance.ts',
      'app/lo/[slug]/page.tsx',
      'components/lo/DraftPreviewBanner.tsx',
      'components/lo/LoSignInForm.tsx',
      'components/lo/LoSetup.tsx',
      'components/lo/LoEditor.tsx',
      'components/lo/LoCalculatorPicker.tsx',
      'components/lo/NmlsVerifyBadge.tsx',
      'emails/LoSignInCodeEmail.tsx',
      'app/lo/start/page.tsx',
      'app/lo/claim/page.tsx',
      'app/lo/edit/page.tsx',
    ]
      .map(read)
      .join('\n')
      .toLowerCase();
    expect(copy).not.toContain('guaranteed');
    expect(copy).not.toContain('you are approved');
    expect(copy).not.toContain('will close');
    expect(copy).not.toContain('—');
    expect(copy).not.toContain('–');
  });
});

describe('owner draft preview', () => {
  const ownerId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  it('shows a draft only to its owner', () => {
    const draft = row({ slug: 'jordan-hale-draft', nmls_manually_verified: false, owner_user_id: ownerId });
    expect(resolveLoPageKind({ publishable: row(), ownerDraft: draft, viewerUserId: null })).toBe('public');
    expect(resolveLoPageKind({ publishable: null, ownerDraft: draft, viewerUserId: ownerId })).toBe('preview');
    expect(resolveLoPageKind({ publishable: null, ownerDraft: draft, viewerUserId: null })).toBe('not-found');
    expect(
      resolveLoPageKind({
        publishable: null,
        ownerDraft: draft,
        viewerUserId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      }),
    ).toBe('not-found');
    expect(resolveLoPageKind({ publishable: null, ownerDraft: null, viewerUserId: ownerId })).toBe('not-found');

    const verifiedDraft = row({ published: false, owner_user_id: ownerId });
    expect(resolveLoPageKind({ publishable: null, ownerDraft: verifiedDraft, viewerUserId: ownerId })).toBe(
      'preview',
    );
    expect(resolveLoPageKind({ publishable: null, ownerDraft: verifiedDraft, viewerUserId: null })).toBe('not-found');
    expect(toOwnerPreviewProfile(verifiedDraft).fullName).toBe('Casey Rivera');
    expect(toPublicLoProfile(verifiedDraft)).toBeNull();

    const lapsed = row({
      slug: 'paid-lo',
      published: true,
      billing_exempt: false,
      subscription_status: 'canceled',
      owner_user_id: ownerId,
    });
    expect(resolveLoPageKind({ publishable: null, ownerDraft: lapsed, viewerUserId: ownerId })).toBe('preview');
    expect(resolveLoPageKind({ publishable: null, ownerDraft: lapsed, viewerUserId: null })).toBe('not-found');
    expect(toOwnerPreviewProfile(lapsed).fullName).toBe('Casey Rivera');
  });

  it('drops drafts for anonymous viewers and other users', async () => {
    const draft = row({
      slug: 'jordan-hale-draft',
      full_name: 'Jordan Hale',
      individual_nmls_id: '0000003',
      nmls_manually_verified: false,
      phone: null,
      owner_user_id: ownerId,
    });
    const fetchRow = vi.fn(async () => ({ data: draft, error: null }));

    await expect(fetchOwnerLoProfile('jordan-hale-draft', null, fetchRow)).resolves.toBeNull();
    expect(fetchRow).not.toHaveBeenCalled();

    await expect(fetchOwnerLoProfile('jordan-hale-draft', ownerId, fetchRow)).resolves.toMatchObject({
      slug: 'jordan-hale-draft',
      owner_user_id: ownerId,
    });
    await expect(
      fetchOwnerLoProfile('jordan-hale-draft', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', fetchRow),
    ).resolves.toBeNull();
    await expect(fetchPublishableLoProfile('jordan-hale-draft', fetchRow)).resolves.toBeNull();

    const preview = toOwnerPreviewProfile(draft);
    expect(preview.fullName).toBe('Jordan Hale');
    expect(preview.nmlsId).toBe('0000003');
    expect(preview.phone).toBeNull();

    const empty = toOwnerPreviewProfile(
      profile({
        nmls_manually_verified: false,
        full_name: null,
        individual_nmls_id: null,
        company_legal_name: null,
        phone: null,
        licensed_states: [],
      }),
    );
    expect(empty.fullName).toBe('Draft page');
    expect(empty.nmlsId).toBe('');
    expect(empty.companyLine).toBe('');
  });
});
