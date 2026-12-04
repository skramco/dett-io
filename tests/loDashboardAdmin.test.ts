import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { buildAdminOverview, isAdminEmail, parseNmlsReviewAction, planNmlsReview } from '../lib/admin/admin';
import { countLoButtonClicks, isLikelyBot, parseLoTrack, summarizeLoEvents, withQrSource } from '../lib/lo/analytics';
import { loPageStatus } from '../lib/lo/dashboard';
import { compactStateFooter, stateDisclosureText } from '../lib/lo/stateFooter';
import { parseSubscriptionAction, planSubscriptionChange } from '../lib/lo/subscriptionChange';
import { creditPackGrantFromSession, creditPackSessionParams, invoicePaymentFromEvent } from '../lib/stripe/creditPack';
import type { BillingRepository, LoBillingRecord } from '../lib/stripe/billing';
import { dispatchStripeEvent } from '../lib/stripe/webhook';
import type { Database } from '../lib/supabase/types';

const root = path.join(__dirname, '..');
const profileId = '11111111-1111-4111-8111-111111111111';
const ownerId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const saved = ['affordability', 'refinance', 'rent-vs-buy', 'va'];

describe('LO plan changes from the dashboard', () => {
  it('parses only the four actions', () => {
    expect(parseSubscriptionAction('cancel')).toBe('cancel');
    expect(parseSubscriptionAction('free')).toBe('free');
    expect(parseSubscriptionAction('delete')).toBeNull();
    expect(parseSubscriptionAction(undefined)).toBeNull();
  });

  it('cancels at period end and keeps the page live until then', () => {
    expect(
      planSubscriptionChange({ action: 'cancel', tier: 'paid', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: null }),
    ).toEqual({ ok: true, change: { cancelAtPeriodEnd: true, freePlanChosen: false, freeCalculatorSlug: null } });
    expect(
      planSubscriptionChange({ action: 'resume', tier: 'paid', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: null }),
    ).toEqual({ ok: true, change: { cancelAtPeriodEnd: false, freePlanChosen: false, freeCalculatorSlug: null } });
    expect(
      planSubscriptionChange({ action: 'cancel', tier: 'free', hasSubscription: false, savedPicks: saved, freeCalculatorSlug: null }),
    ).toMatchObject({ ok: false });
  });

  it('downgrades to one of the calculators the LO already had', () => {
    expect(
      planSubscriptionChange({ action: 'downgrade', tier: 'paid', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: 'va' }),
    ).toEqual({ ok: true, change: { cancelAtPeriodEnd: true, freePlanChosen: true, freeCalculatorSlug: 'va' } });
    // Not one of the saved four.
    expect(
      planSubscriptionChange({ action: 'downgrade', tier: 'paid', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: 'fha' }),
    ).toMatchObject({ ok: false });
    expect(
      planSubscriptionChange({ action: 'downgrade', tier: 'paid', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: null }),
    ).toMatchObject({ ok: false });
  });

  it('lets a lapsed page pick the free plan, and never touches a sample page', () => {
    expect(
      planSubscriptionChange({ action: 'free', tier: 'lapsed', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: 'refinance' }),
    ).toEqual({ ok: true, change: { cancelAtPeriodEnd: null, freePlanChosen: true, freeCalculatorSlug: 'refinance' } });
    expect(
      planSubscriptionChange({ action: 'free', tier: 'paid', hasSubscription: true, savedPicks: saved, freeCalculatorSlug: 'refinance' }),
    ).toMatchObject({ ok: false });
    expect(
      planSubscriptionChange({ action: 'cancel', tier: 'exempt', hasSubscription: false, savedPicks: saved, freeCalculatorSlug: null }),
    ).toMatchObject({ ok: false });
  });
});

describe('LO page status on the dashboard', () => {
  const base = {
    published: true,
    billing_exempt: false,
    subscription_status: 'active',
    free_plan_chosen: false,
    preapproval_label: null,
    nmls_manually_verified: false,
    nmls_verified_id: '1234567',
    individual_nmls_id: '1234567',
    nmls_check_result: 'verified' as const,
  };

  it('says pending authorization until the NMLS ID is approved', () => {
    expect(loPageStatus({ profile: base, ready: true })).toBe('live');
    expect(loPageStatus({ profile: { ...base, nmls_verified_id: null, nmls_check_result: null }, ready: true })).toBe('pending_authorization');
    expect(loPageStatus({ profile: { ...base, nmls_verified_id: null, nmls_check_result: 'rejected' }, ready: true })).toBe('not_approved');
    expect(loPageStatus({ profile: { ...base, subscription_status: 'canceled' }, ready: true })).toBe('plan_ended');
    expect(loPageStatus({ profile: { ...base, subscription_status: 'canceled', free_plan_chosen: true }, ready: true })).toBe('live');
    expect(loPageStatus({ profile: { ...base, published: false }, ready: true })).toBe('draft');
    expect(loPageStatus({ profile: { ...base, billing_exempt: true, nmls_verified_id: null }, ready: true })).toBe('live');
  });
});

describe('temporary authority', () => {
  it('never calls a temporary authority state licensed', () => {
    const fields = {
      full_name: 'Casey Demo',
      individual_nmls_id: '1234567',
      company_legal_name: 'Demo Mortgage LLC',
      company_dba: null,
      company_nmls_id: '7654321',
      temporary_authority_states: ['TX', 'GA'],
      address: '100 Sample Street, Austin, TX 78701',
      phone: '512-555-0100',
      state_license_info: { TX: { license_type: 'mortgage_company' } },
    };
    const ta = stateDisclosureText(fields, 'TX') ?? '';
    expect(ta).toContain('temporary authority in Texas');
    expect(ta.toLowerCase()).not.toContain('licensed in');
    const ga = stateDisclosureText(fields, 'GA') ?? '';
    expect(ga).toContain('has temporary authority to operate in Georgia');
    expect(ga).not.toMatch(/licensed in/i);
    expect(stateDisclosureText({ ...fields, temporary_authority_states: [] }, 'TX')).toContain('licensed in Texas');
    const compact = compactStateFooter({ ...fields, phone: '' }, ['CO', 'TX', 'GA']);
    expect(compact).toBeNull(); // Every state needs the business phone.
    const withPhone = compactStateFooter(fields, ['CO', 'TX', 'GA']);
    // Colorado has its own licensure sentence, so nothing lands in the generic one.
    expect(withPhone?.licensedIn).toEqual([]);
    expect(withPhone?.temporaryIn).toEqual(['Texas']);
    expect(withPhone?.stateNotes.map((note) => note.code)).toEqual(['CO', 'GA']);
  });
});

describe('LO analytics', () => {
  it('tags QR links so scans can be counted', () => {
    expect(withQrSource('https://dett.io/lo/casey')).toBe('https://dett.io/lo/casey?src=qr');
    expect(withQrSource('https://dett.io/lo/casey/p/x?a=1')).toBe('https://dett.io/lo/casey/p/x?a=1&src=qr');
  });

  it('accepts only known events and drops anything else', () => {
    expect(parseLoTrack({ slug: 'casey-demo', kind: 'page_view', source: 'qr' })).toEqual({
      slug: 'casey-demo',
      kind: 'page_view',
      calculator: null,
      pageId: null,
      source: 'qr',
    });
    expect(parseLoTrack({ slug: 'casey-demo', kind: 'calculator_open', calculator: 'refinance' })).toMatchObject({ calculator: 'refinance' });
    expect(parseLoTrack({ slug: 'casey-demo', kind: 'calculator_open' })).toBeNull();
    expect(parseLoTrack({ slug: 'casey-demo', kind: 'lead' })).toBeNull();
    expect(parseLoTrack({ slug: 'Casey Demo', kind: 'page_view' })).toBeNull();
    expect(parseLoTrack({ slug: 'casey-demo', kind: 'flyer_view', pageId: 'not-a-uuid' })).toBeNull();
    expect(isLikelyBot('Googlebot/2.1')).toBe(true);
    expect(isLikelyBot(null)).toBe(true);
    expect(isLikelyBot('Mozilla/5.0 (iPhone)')).toBe(false);
  });

  it('summarizes the last 30 days', () => {
    const now = new Date('2026-12-04T12:00:00.000Z');
    const summary = summarizeLoEvents(
      [
        { kind: 'page_view', calculator_slug: null, property_page_id: null, source: 'qr', created_at: '2026-12-04T10:00:00.000Z' },
        { kind: 'page_view', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-12-03T10:00:00.000Z' },
        { kind: 'calculator_open', calculator_slug: 'va', property_page_id: null, source: null, created_at: '2026-12-03T10:01:00.000Z' },
        { kind: 'calculator_open', calculator_slug: 'va', property_page_id: null, source: null, created_at: '2026-12-03T10:02:00.000Z' },
        { kind: 'calculator_open', calculator_slug: 'fha', property_page_id: null, source: null, created_at: '2026-12-03T10:03:00.000Z' },
        { kind: 'flyer_view', calculator_slug: null, property_page_id: 'x', source: 'qr', created_at: '2026-12-02T10:00:00.000Z' },
        { kind: 'lead', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-12-02T10:00:00.000Z' },
        { kind: 'share', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-12-02T10:00:00.000Z' },
        { kind: 'page_view', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-10-01T10:00:00.000Z' },
        { kind: 'apply_click', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-12-04T10:01:00.000Z' },
        { kind: 'apply_click', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-12-04T10:02:00.000Z' },
        { kind: 'call_click', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-12-04T10:03:00.000Z' },
        { kind: 'email_click', calculator_slug: null, property_page_id: null, source: null, created_at: '2026-10-01T10:03:00.000Z' },
      ],
      now,
    );
    expect(summary).toMatchObject({ pageViews: 2, qrScans: 2, calculatorOpens: 3, flyerViews: 1, shares: 1, leads: 1 });
    // Button taps count on their own and never as page views.
    expect(summary.buttonClicks).toEqual({ apply: 2, call: 1, email: 0 });
    expect(summary.calculators).toEqual([
      { slug: 'va', count: 2 },
      { slug: 'fha', count: 1 },
    ]);
    expect(summary.daily).toHaveLength(30);
    expect(summary.daily.at(-1)).toEqual({ date: '2026-12-04', views: 1 });
  });

  it('accepts button taps and counts them by kind', () => {
    expect(parseLoTrack({ slug: 'mark-test', kind: 'apply_click' })).toMatchObject({ kind: 'apply_click', calculator: null, pageId: null });
    expect(parseLoTrack({ slug: 'mark-test', kind: 'call_click' })?.kind).toBe('call_click');
    expect(parseLoTrack({ slug: 'mark-test', kind: 'button_mash' })).toBeNull();
    expect(countLoButtonClicks([{ kind: 'apply_click' }, { kind: 'email_click' }, { kind: 'page_view' }])).toEqual({ apply: 1, call: 0, email: 1 });
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-button-clicks.sql'), 'utf8');
    for (const kind of ['apply_click', 'call_click', 'email_click', 'page_view', 'qr_scan']) expect(sql).toContain(`'${kind}'`);
  });

  it('stores no IP address or user agent', () => {
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-free-tier.sql'), 'utf8');
    const table = sql.slice(sql.indexOf('CREATE TABLE IF NOT EXISTS lo_page_events'));
    const body = table.slice(0, table.indexOf(');'));
    expect(body).not.toMatch(/ip|user_agent/i);
  });
});

describe('flyer credit packs', () => {
  const paid = {
    id: 'cs_test_pack',
    mode: 'payment',
    payment_status: 'paid',
    amount_total: 2000,
    currency: 'usd',
    created: 1_764_806_400,
    client_reference_id: profileId,
    metadata: { credit_pack: 'flyers', profile_id: profileId, owner_user_id: ownerId },
  };

  it('grants only paid credit-pack sessions', () => {
    expect(creditPackGrantFromSession(paid)).toMatchObject({ profileId, ownerUserId: ownerId, sessionId: 'cs_test_pack', amountCents: 2000 });
    expect(creditPackGrantFromSession({ ...paid, payment_status: 'unpaid' })).toBeNull();
    expect(creditPackGrantFromSession({ ...paid, mode: 'subscription' })).toBeNull();
    expect(creditPackGrantFromSession({ ...paid, metadata: { profile_id: profileId } })).toBeNull();
    expect(creditPackGrantFromSession({ ...paid, amount_total: 0 })).toBeNull();
  });

  it('opens a one-time Checkout that returns to the dashboard', () => {
    const params = creditPackSessionParams({
      profileId,
      ownerUserId: ownerId,
      email: 'lo@example.com',
      customerId: null,
      origin: 'https://dett.io',
      priceId: 'price_pack',
    });
    expect(params.mode).toBe('payment');
    expect(params.success_url).toBe('https://dett.io/lo/dashboard?credits=success&session_id={CHECKOUT_SESSION_ID}');
    expect(params.metadata).toMatchObject({ credit_pack: 'flyers', profile_id: profileId });
  });

  function repo(owner: string | undefined, record: Partial<LoBillingRecord> | null = null): BillingRepository {
    return {
      async profileOwner() {
        return owner;
      },
      async getByProfileId() {
        return record as LoBillingRecord | null;
      },
      async findBySubscriptionId(id) {
        return record?.stripe_subscription_id === id ? (record as LoBillingRecord) : null;
      },
      async findByCustomerId(id) {
        return record?.stripe_customer_id === id ? (record as LoBillingRecord) : null;
      },
      async save() {},
    };
  }

  it('adds the pack from the webhook only for the right owner', async () => {
    const grant = vi.fn(async () => {});
    const event = { type: 'checkout.session.completed', created: 10, data: { object: paid } };
    const retrieveSubscription = vi.fn();
    expect(await dispatchStripeEvent(event, { repo: repo(ownerId), retrieveSubscription, grantCreditPack: grant })).toBe('updated');
    expect(grant).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 2000, sessionId: 'cs_test_pack' }));
    expect(await dispatchStripeEvent(event, { repo: repo('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'), retrieveSubscription, grantCreditPack: grant })).toBe('ignored');
    expect(await dispatchStripeEvent(event, { repo: repo(undefined), retrieveSubscription, grantCreditPack: grant })).toBe('ignored');
    expect(grant).toHaveBeenCalledOnce();
    expect(retrieveSubscription).not.toHaveBeenCalled();
  });

  it('records paid subscription invoices for the admin page', async () => {
    expect(invoicePaymentFromEvent({ id: 'in_1', amount_paid: 500, currency: 'usd', subscription: 'sub_1', customer: 'cus_1' })).toMatchObject({
      invoiceId: 'in_1',
      subscriptionId: 'sub_1',
      amountCents: 500,
    });
    expect(
      invoicePaymentFromEvent({ id: 'in_2', amount_paid: 500, parent: { subscription_details: { subscription: 'sub_2' } } }),
    ).toMatchObject({ subscriptionId: 'sub_2' });
    const record = vi.fn(async () => {});
    const event = { type: 'invoice.paid', created: 10, data: { object: { id: 'in_1', amount_paid: 500, subscription: 'sub_1' } } };
    const known = repo(ownerId, { profile_id: profileId, stripe_subscription_id: 'sub_1', stripe_customer_id: 'cus_1' });
    expect(await dispatchStripeEvent(event, { repo: known, retrieveSubscription: vi.fn(), recordInvoice: record })).toBe('updated');
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 500 }), profileId);
    expect(await dispatchStripeEvent(event, { repo: repo(ownerId), retrieveSubscription: vi.fn(), recordInvoice: record })).toBe('ignored');
  });
});

type ProfileRow = Database['public']['Tables']['lo_profiles']['Row'];

function profileRow(overrides: Partial<ProfileRow> = {}): ProfileRow {
  return {
    id: profileId,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    slug: 'casey-demo',
    full_name: 'Casey Demo',
    photo_url: null,
    title: 'Loan Officer',
    logo_url: null,
    tagline: null,
    individual_nmls_id: '1234567',
    company_legal_name: 'Demo Mortgage LLC',
    company_dba: null,
    company_nmls_id: '7654321',
    address: null,
    phone: null,
    email: 'page@example.com',
    preapproval_url: null,
    primary_color: null,
    licensed_states: ['TX'],
    state_disclosures: {},
    equal_housing_variant: 'opportunity',
    nmls_manually_verified: false,
    published: false,
    billing_exempt: false,
    subscription_status: null,
    hide_powered_by: false,
    company_attested_at: null,
    company_attestation_text: null,
    owner_user_id: ownerId,
    free_calculator_slug: null,
    free_plan_chosen: false,
    preapproval_label: null,
    temporary_authority_states: [],
    nmls_verified_id: null,
    nmls_verified_at: null,
    nmls_check_result: null,
    nmls_checked_at: null,
    ...overrides,
  };
}

describe('Dett.io admin', () => {
  it('lets in only listed emails, and nobody when the list is unset', () => {
    expect(isAdminEmail('Owner@Example.com', 'owner@example.com, second@example.com')).toBe(true);
    expect(isAdminEmail('second@example.com', 'owner@example.com, second@example.com')).toBe(true);
    expect(isAdminEmail('someone@example.com', 'owner@example.com')).toBe(false);
    expect(isAdminEmail('owner@example.com', '')).toBe(false);
    expect(isAdminEmail(null, 'owner@example.com')).toBe(false);
  });

  it('approves the current NMLS ID, and reject or revoke take the page private', () => {
    const at = '2026-12-04T00:00:00.000Z';
    expect(parseNmlsReviewAction('approve')).toBe('approve');
    expect(parseNmlsReviewAction('delete')).toBeNull();
    expect(planNmlsReview({ action: 'approve', individualNmlsId: ' 1234567 ', at })).toEqual({
      ok: true,
      nmlsId: '1234567',
      patch: { nmls_verified_id: '1234567', nmls_verified_at: at, nmls_check_result: 'verified', nmls_checked_at: at },
    });
    expect(planNmlsReview({ action: 'approve', individualNmlsId: null, at })).toMatchObject({ ok: false });
    expect(planNmlsReview({ action: 'reject', individualNmlsId: '1234567', at })).toMatchObject({
      ok: true,
      patch: { nmls_verified_id: null, nmls_check_result: 'rejected', published: false },
    });
    expect(planNmlsReview({ action: 'revoke', individualNmlsId: '1234567', at })).toMatchObject({
      ok: true,
      patch: { nmls_verified_id: null, nmls_manually_verified: false, nmls_check_result: null, published: false },
    });
  });

  it('shows every page with status, account, payments, balances and visits', () => {
    const now = new Date('2026-12-04T00:00:00.000Z');
    const live = profileRow({
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'live-lo',
      created_at: '2026-10-01T00:00:00.000Z',
      published: true,
      subscription_status: 'active',
      nmls_verified_id: '1234567',
      nmls_check_result: 'verified',
    });
    const pending = profileRow({ id: '33333333-3333-4333-8333-333333333333', slug: 'pending-lo', individual_nmls_id: '5555555' });
    const overview = buildAdminOverview({
      profiles: [live, pending],
      billing: [
        {
          profile_id: live.id,
          status: 'active',
          billing_period: 'monthly',
          current_period_end: '2026-12-31T00:00:00.000Z',
          cancel_at_period_end: true,
          calculator_addon: 'none',
          remove_branding: false,
        },
      ],
      payments: [
        { profile_id: live.id, amount_cents: 500 },
        { profile_id: live.id, amount_cents: 2000 },
      ],
      ledger: [
        { profile_id: live.id, amount_cents: 2000 },
        { profile_id: live.id, amount_cents: -200 },
      ],
      picks: [{ profile_id: live.id }, { profile_id: live.id }],
      flyers: [{ profile_id: live.id }],
      freeUsage: [{ nmls_id: '1234567' }, { nmls_id: '1234567' }],
      events: [
        { profile_id: live.id, kind: 'page_view' },
        { profile_id: live.id, kind: 'lead' },
        { profile_id: pending.id, kind: 'page_view' },
      ],
      accountEmails: new Map([[ownerId, 'lo@example.com']]),
      now,
    });
    // Pages waiting on approval come first.
    expect(overview.rows.map((row) => row.slug)).toEqual(['pending-lo', 'live-lo']);
    expect(overview.rows[1]).toMatchObject({
      status: 'live',
      approved: true,
      tier: 'paid',
      accountEmail: 'lo@example.com',
      profileEmail: 'page@example.com',
      cancelAtPeriodEnd: true,
      paidCents: 2500,
      creditCents: 1800,
      flyers: 1,
      freeFlyersUsed: 2,
      calculators: 2,
      views30: 1,
      leads30: 1,
    });
    expect(overview.rows[0]).toMatchObject({ status: 'pending_authorization', approved: false, paidCents: 0 });
    expect(overview.totals).toMatchObject({ pages: 2, live: 1, pendingAuthorization: 1, paid: 1, free: 1, paidCents: 2500, signups30: 1 });
  });

  it('keeps the admin page and route behind the email list', () => {
    const page = readFileSync(path.join(root, 'app/admin/page.tsx'), 'utf8');
    const route = readFileSync(path.join(root, 'app/api/admin/nmls/route.ts'), 'utf8');
    expect(page).toContain('isAdminEmail(session.user.email)');
    expect(page).toContain('notFound()');
    expect(page).toContain('index: false');
    expect(route).toContain('isAdminEmail(session.user.email)');
    for (const source of [page, route]) expect(source).not.toMatch(/@[a-z0-9-]+\.(com|io)/i);
  });
});

describe('round 2 copy', () => {
  it('uses no em dashes and never the banned phrase', () => {
    const files = [
      'components/lo/dashboard/LoDashboard.tsx',
      'components/admin/AdminDashboard.tsx',
      'lib/lo/dashboard.ts',
      'lib/lo/subscriptionChange.ts',
      'lib/admin/admin.ts',
      'components/lo/editor/LicensingFields.tsx',
      'components/lo/flyers/FlyerStudio.tsx',
      'lib/lo/flyerPricing.ts',
    ];
    for (const file of files) {
      const source = readFileSync(path.join(root, file), 'utf8');
      expect(source, file).not.toMatch(/[—–]/);
      expect(source.toLowerCase(), file).not.toContain('plain english');
    }
  });
});
