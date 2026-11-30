import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { checkoutErrorLogFields, loCheckoutSessionParams, startLoCheckout, type LoCheckoutProfile } from '../lib/stripe/checkout';
import { STRIPE_ENV_NAMES, STRIPE_WEBHOOK_PATH } from '../lib/stripe/env';
import {
  applyBillingUpdate,
  type BillingRepository,
  type LoBillingRecord,
} from '../lib/stripe/billing';
import { dispatchStripeEvent, handleStripeWebhook, type StripeEventShape } from '../lib/stripe/webhook';

const root = path.join(__dirname, '..');
const secret = 'whsec_test_fixture';
const stripe = new Stripe('sk_test_fixture_not_a_real_key');
const profileId = '11111111-1111-4111-8111-111111111111';
const ownerId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PAN = '4242424242424242';

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function memoryBilling(spec: { missing?: boolean; owner?: string | null } = {}) {
  const owner = spec.missing ? undefined : spec.owner === undefined ? ownerId : spec.owner;
  let row: LoBillingRecord | null = null;
  const repo: BillingRepository = {
    async profileOwner() {
      return owner;
    },
    async getByProfileId() {
      return row;
    },
    async findBySubscriptionId(subscriptionId) {
      return row?.stripe_subscription_id === subscriptionId ? row : null;
    },
    async findByCustomerId(customerId) {
      return row?.stripe_customer_id === customerId ? row : null;
    },
    async save(record) {
      row = record;
    },
  };
  return { repo, current: () => row };
}

function subscription(status: string, created = 100) {
  return {
    id: 'sub_test_123',
    object: 'subscription',
    status,
    created,
    customer: 'cus_test_123',
    cancel_at_period_end: false,
    metadata: { profile_id: profileId, owner_user_id: ownerId },
    items: {
      data: [{ current_period_start: 1_700_000_000, current_period_end: 1_702_592_000 }],
    },
  };
}

function event(type: string, object: unknown, created: number): StripeEventShape {
  return { type, created, data: { object } };
}

const logs: unknown[][] = [];
const spies = ['log', 'info', 'warn', 'error', 'debug'] as const;

afterEach(() => {
  vi.restoreAllMocks();
  logs.length = 0;
});

function watchConsole() {
  for (const method of spies) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      logs.push(args);
    });
  }
}

describe('Stripe checkout', () => {
  const profile: LoCheckoutProfile = {
    id: profileId,
    email: 'lo@example.com',
    nmls_manually_verified: true,
    billing_exempt: false,
    subscription_status: null,
  };

  it('builds one hosted subscription session for the env price', () => {
    const params = loCheckoutSessionParams({
      profileId,
      ownerUserId: ownerId,
      email: 'lo@example.com',
      customerId: null,
      priceId: 'price_test123',
      origin: 'https://dett.io',
    });
    expect(params.mode).toBe('subscription');
    expect(params.line_items).toEqual([{ price: 'price_test123', quantity: 1 }]);
    expect(params.success_url).toBe('https://dett.io/lo/edit?checkout=success&session_id={CHECKOUT_SESSION_ID}');
    expect(params.cancel_url).toBe('https://dett.io/lo/edit?checkout=cancel');
    expect(params.customer_email).toBe('lo@example.com');
    expect(params.customer).toBeUndefined();
    expect(params.metadata).toEqual({ profile_id: profileId, owner_user_id: ownerId });
    expect(JSON.stringify(params)).not.toContain('unit_amount');
    expect(JSON.stringify(params)).not.toMatch(/"price":\s*"\d/);

    const existing = loCheckoutSessionParams({
      profileId,
      ownerUserId: ownerId,
      email: 'lo@example.com',
      customerId: 'cus_test_123',
      priceId: 'price_test123',
      origin: 'https://dett.io',
    });
    expect(existing.customer).toBe('cus_test_123');
    expect(existing.customer_email).toBeUndefined();
  });

  it('does not call Stripe when billing is not configured or the page is not verified', async () => {
    const createSession = vi.fn(async () => ({ url: 'https://checkout.stripe.com/c/pay/cs_test' }));
    const missing = await startLoCheckout({
      userId: ownerId,
      profile,
      customerId: null,
      priceId: null,
      origin: 'https://dett.io',
      createSession,
    });
    expect(missing.status).toBe(503);
    const amount = await startLoCheckout({
      userId: ownerId,
      profile,
      customerId: null,
      priceId: '49',
      origin: 'https://dett.io',
      createSession,
    });
    expect(amount.status).toBe(503);
    const pending = await startLoCheckout({
      userId: ownerId,
      profile: { ...profile, nmls_manually_verified: false },
      customerId: null,
      priceId: 'price_test123',
      origin: 'https://dett.io',
      createSession,
    });
    expect(pending.status).toBe(400);
    const active = await startLoCheckout({
      userId: ownerId,
      profile: { ...profile, subscription_status: 'active' },
      customerId: null,
      priceId: 'price_test123',
      origin: 'https://dett.io',
      createSession,
    });
    expect(active.status).toBe(200);
    if (!active.body.ok) throw new Error('expected an active subscription');
    expect(active.body).toEqual({ ok: true, alreadyActive: true });
    expect(createSession).not.toHaveBeenCalled();
  });

  it('returns the hosted Checkout url', async () => {
    const createSession = vi.fn(async () => ({ url: 'https://checkout.stripe.com/c/pay/cs_test' }));
    const started = await startLoCheckout({
      userId: ownerId,
      profile,
      customerId: null,
      priceId: 'price_test123',
      origin: 'https://dett.io',
      createSession,
    });
    expect(started).toEqual({
      status: 200,
      body: { ok: true, url: 'https://checkout.stripe.com/c/pay/cs_test' },
    });
    expect(createSession).toHaveBeenCalledOnce();
  });
});

describe('Stripe webhook', () => {
  async function post(payload: string, signature: string | null) {
    const headers = new Headers({ 'content-type': 'application/json' });
    if (signature) headers.set('stripe-signature', signature);
    return new Request('https://dett.io/api/stripe/webhook', { method: 'POST', headers, body: payload });
  }

  it('rejects a missing or bad signature and does not write', async () => {
    watchConsole();
    const billing = memoryBilling();
    const payload = JSON.stringify({
      id: 'evt_bad',
      object: 'event',
      type: 'customer.subscription.updated',
      created: 10,
      data: { object: { ...subscription('active'), number: PAN } },
    });
    const missing = await handleStripeWebhook(await post(payload, null), {
      webhookSecret: secret,
      ready: true,
      constructEvent: (body, header, key) => stripe.webhooks.constructEvent(body, header, key),
      retrieveSubscription: async () => subscription('active'),
      repo: billing.repo,
    });
    expect(missing.status).toBe(400);
    const signed = await stripe.webhooks.generateTestHeaderStringAsync({ payload, secret });
    const bad = await handleStripeWebhook(await post(payload, `${signed}tampered`), {
      webhookSecret: secret,
      ready: true,
      constructEvent: (body, header, key) => stripe.webhooks.constructEvent(body, header, key),
      retrieveSubscription: async () => subscription('active'),
      repo: billing.repo,
    });
    expect(bad.status).toBe(400);
    expect(await bad.text()).not.toContain(PAN);
    expect(billing.current()).toBeNull();
    expect(JSON.stringify(logs)).not.toContain(PAN);

    const unconfigured = await handleStripeWebhook(await post(payload, signed), {
      webhookSecret: null,
      ready: true,
      constructEvent: (body, header, key) => stripe.webhooks.constructEvent(body, header, key),
      retrieveSubscription: async () => subscription('active'),
      repo: billing.repo,
    });
    expect(unconfigured.status).toBe(503);
    expect(billing.current()).toBeNull();
  });

  it('records checkout completion, updates, and cancellation', async () => {
    const billing = memoryBilling();
    const retrieve = vi.fn(async () => subscription('active', 40));
    const checkout = await dispatchStripeEvent(
      event(
        'checkout.session.completed',
        {
          id: 'cs_test_123',
          mode: 'subscription',
          client_reference_id: profileId,
          customer: 'cus_test_123',
          subscription: 'sub_test_123',
          metadata: { profile_id: profileId, owner_user_id: ownerId },
        },
        50,
      ),
      { repo: billing.repo, retrieveSubscription: retrieve },
    );
    expect(checkout).toBe('updated');
    expect(billing.current()).toMatchObject({
      profile_id: profileId,
      owner_user_id: ownerId,
      stripe_customer_id: 'cus_test_123',
      stripe_subscription_id: 'sub_test_123',
      status: 'active',
      current_period_end: new Date(1_702_592_000 * 1000).toISOString(),
      last_event_created: 50,
    });

    const older = await dispatchStripeEvent(
      event('customer.subscription.updated', subscription('incomplete', 10), 40),
      { repo: billing.repo, retrieveSubscription: retrieve },
    );
    expect(older).toBe('ignored');
    expect(billing.current()?.status).toBe('active');

    const lapsed = await dispatchStripeEvent(
      event('customer.subscription.updated', subscription('past_due', 40), 80),
      { repo: billing.repo, retrieveSubscription: retrieve },
    );
    expect(lapsed).toBe('updated');
    expect(billing.current()?.status).toBe('past_due');

    const canceled = await dispatchStripeEvent(
      event('customer.subscription.deleted', subscription('canceled', 40), 90),
      { repo: billing.repo, retrieveSubscription: retrieve },
    );
    expect(canceled).toBe('updated');
    expect(billing.current()?.status).toBe('canceled');
    expect(retrieve).toHaveBeenCalledOnce();
  });

  it('ignores unsigned-looking events, unknown types, and the wrong owner', async () => {
    watchConsole();
    const billing = memoryBilling();
    const ignored = await dispatchStripeEvent(
      event('invoice.paid', { number: PAN, customer: 'cus_test_123' }, 10),
      { repo: billing.repo, retrieveSubscription: async () => subscription('active') },
    );
    expect(ignored).toBe('ignored');
    expect(billing.current()).toBeNull();

    const wrongOwner = await dispatchStripeEvent(
      event(
        'customer.subscription.updated',
        { ...subscription('active'), metadata: { profile_id: profileId, owner_user_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' } },
        10,
      ),
      { repo: billing.repo, retrieveSubscription: async () => subscription('active') },
    );
    expect(wrongOwner).toBe('ignored');
    expect(billing.current()).toBeNull();

    const missingProfile = memoryBilling({ missing: true });
    const unknown = await dispatchStripeEvent(
      event('customer.subscription.created', subscription('active'), 10),
      { repo: missingProfile.repo, retrieveSubscription: async () => subscription('active') },
    );
    expect(unknown).toBe('ignored');
    expect(missingProfile.current()).toBeNull();
    expect(JSON.stringify(logs)).not.toContain(PAN);

    const signedPayload = JSON.stringify({
      id: 'evt_invoice',
      object: 'event',
      type: 'invoice.paid',
      created: 10,
      data: { object: { number: PAN } },
    });
    const signature = await stripe.webhooks.generateTestHeaderStringAsync({ payload: signedPayload, secret });
    const response = await handleStripeWebhook(
      new Request('https://dett.io/api/stripe/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': signature },
        body: signedPayload,
      }),
      {
        webhookSecret: secret,
        ready: true,
        constructEvent: (body, header, key) => stripe.webhooks.constructEvent(body, header, key),
        retrieveSubscription: async () => subscription('active'),
        repo: billing.repo,
      },
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('{"received":true}');
    expect(billing.current()).toBeNull();
  });

  it('does not write when the database is not ready', async () => {
    const billing = memoryBilling();
    const payload = JSON.stringify({
      id: 'evt_ready',
      object: 'event',
      type: 'customer.subscription.updated',
      created: 10,
      data: { object: subscription('active') },
    });
    const signature = await stripe.webhooks.generateTestHeaderStringAsync({ payload, secret });
    const response = await handleStripeWebhook(
      new Request('https://dett.io/api/stripe/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': signature },
        body: payload,
      }),
      {
        webhookSecret: secret,
        ready: false,
        constructEvent: (body, header, key) => stripe.webhooks.constructEvent(body, header, key),
        retrieveSubscription: async () => subscription('active'),
        repo: billing.repo,
      },
    );
    expect(response.status).toBe(503);
    expect(billing.current()).toBeNull();
  });

  it('keeps an older event from replacing a newer status', async () => {
    const billing = memoryBilling();
    await applyBillingUpdate(billing.repo, {
      profileId,
      ownerUserId: ownerId,
      customerId: 'cus_test_123',
      subscriptionId: 'sub_test_123',
      status: 'active',
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      eventCreated: 20,
    });
    const result = await applyBillingUpdate(billing.repo, {
      profileId,
      ownerUserId: ownerId,
      customerId: 'cus_test_123',
      subscriptionId: 'sub_test_123',
      status: 'canceled',
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      eventCreated: 10,
    });
    expect(result).toBe('ignored');
    expect(billing.current()?.status).toBe('active');
  });
});

describe('checkout error log', () => {
  it('keeps Stripe and Supabase failure details and drops secrets', () => {
    const fields = checkoutErrorLogFields({
      type: 'invalid_request_error',
      code: 'resource_missing',
      statusCode: 400,
      message: 'No such price for casey@example.com sk_live_abc123secret',
      headers: { Authorization: 'Bearer sk_live_shouldnotappear' },
      email: 'casey@example.com',
    });
    expect(fields).toEqual({
      type: 'invalid_request_error',
      code: 'resource_missing',
      statusCode: 400,
      message: 'No such price for [redacted] [redacted]',
    });
    const encoded = JSON.stringify(fields);
    expect(encoded).not.toContain('casey@');
    expect(encoded).not.toContain('sk_live_');
    expect(encoded).not.toContain('Authorization');
    expect(checkoutErrorLogFields({ message: 'permission denied for table lo_profiles', code: '42501' })).toEqual({
      type: null,
      code: '42501',
      statusCode: null,
      message: 'permission denied for table lo_profiles',
    });
    expect(checkoutErrorLogFields(null)).toEqual({
      type: null,
      code: null,
      statusCode: null,
      message: 'checkout failed',
    });

    const route = read('app/api/stripe/checkout/route.ts');
    expect(route).toContain("console.error('[stripe-checkout]', checkoutErrorLogFields(failure))");
    expect(route).toContain('error: UNAVAILABLE');
    expect(route).toContain('{ status: 503 }');
    expect(route).not.toContain('profile lookup failed');
  });
});

describe('billing setup files', () => {
  it('documents env vars and the webhook without committing secrets', () => {
    const readme = read('README.md');
    const schema = read('lib/supabase/schema.sql');
    const paste = read('lib/supabase/lo-billing.sql');
    const seed = read('lib/supabase/seed-lo-profiles.sql');
    const appSource = ['app/api/stripe/checkout/route.ts', 'app/api/stripe/webhook/route.ts', 'lib/stripe/checkout.ts', 'lib/stripe/env.ts', 'components/lo/LoEditor.tsx']
      .map(read)
      .join('\n');

    for (const name of STRIPE_ENV_NAMES) expect(readme).toContain(name);
    expect(readme).toContain(`https://dett.io${STRIPE_WEBHOOK_PATH}`);
    expect(readme).toContain('checkout.session.completed');
    expect(readme).toContain('customer.subscription.updated');
    expect(readme).toContain('customer.subscription.deleted');
    expect(schema).toContain('CREATE TABLE IF NOT EXISTS lo_billing');
    expect(paste).toContain('CREATE TABLE IF NOT EXISTS lo_billing');
    expect(schema).toContain('p.billing_exempt IS TRUE');
    expect(paste).toContain('p.billing_exempt IS TRUE');
    expect(schema).toContain("p.subscription_status = 'active'");
    expect(paste).toContain("p.subscription_status = 'active'");
    expect(schema).toContain('NEW.billing_exempt := OLD.billing_exempt');
    expect(paste).toContain('NEW.subscription_status := NULL');
    expect(seed).toContain('SET billing_exempt = TRUE');
    expect(appSource).not.toContain('sk_live_');
    expect(appSource).not.toContain('whsec_');
    expect(appSource).not.toMatch(/unit_amount|price_\d|\$\d/);
    expect(appSource).not.toContain('CardElement');
    expect(appSource).not.toContain('cc-number');
    expect(appSource).not.toContain('CardNumberElement');
  });
});
