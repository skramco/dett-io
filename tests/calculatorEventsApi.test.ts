import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMBED_CALCULATOR_SLUGS } from '../lib/embed/catalog';

const insert = vi.hoisted(() =>
  vi.fn(
    async (row: {
      calculator_slug: string;
      source: string;
      referring_domain: string | null;
      inputs: Record<string, unknown>;
      event_date?: string;
      ip?: string;
    }) => ({
      error: row.calculator_slug
        ? (null as { message: string } | null)
        : { message: 'missing slug' },
    })
  )
);
const createClient = vi.hoisted(() =>
  vi.fn((url: string, key: string) => {
    if (!url || !key) throw new Error('missing supabase config');
    return {
      from: (table: string) => {
        if (table !== 'calculator_events') throw new Error(`unexpected table ${table}`);
        return { insert };
      },
    };
  })
);

vi.mock('@supabase/supabase-js', () => ({
  createClient,
}));

import { CALCULATOR_EVENT_MAX_BODY_BYTES, GET, POST } from '../app/api/calculator-events/route';

const root = path.resolve(__dirname, '..');

function insertedRow() {
  const row = insert.mock.calls.at(0)?.[0];
  if (!row) throw new Error('expected an insert');
  return row;
}

function post(body: unknown, url = 'http://localhost/api/calculator-events') {
  return POST(
    new Request(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.9',
        'user-agent': 'SecretAgent/1.0',
        cookie: 'sid=abc',
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  );
}

describe('POST /api/calculator-events', () => {
  beforeEach(() => {
    insert.mockClear();
    createClient.mockClear();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-test-key';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test-key';
  });

  it('rejects GET and ignores query-string inputs', async () => {
    const res = await GET();
    expect(res.status).toBe(405);
    expect(insert).not.toHaveBeenCalled();

    const posted = await post(
      {
        calculator_slug: 'mortgage-cost',
        source: 'site',
        referring_domain: 'https://evil.example/secret?zip=90210',
        event_date: '1999-01-01',
        ip: '203.0.113.9',
        inputs: {
          homePrice: 456_789,
          interestRate: 6.875,
          creditScore: 741,
          zip: '78701',
          email: 'person@example.com',
        },
      },
      'http://localhost/api/calculator-events?homePrice=111111&zip=90210&ip=198.51.100.20'
    );
    expect(posted.status).toBe(200);
    expect(await posted.json()).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledTimes(1);

    const row = insertedRow();
    expect(Object.keys(row).sort()).toEqual(
      ['calculator_slug', 'inputs', 'referring_domain', 'source'].sort()
    );
    expect(row.calculator_slug).toBe('mortgage-cost');
    expect(row.source).toBe('site');
    expect(row.referring_domain).toBeNull();
    expect(row.event_date).toBeUndefined();

    const inputs = row.inputs as Record<string, unknown>;
    expect(inputs.homePrice).toBe(460_000);
    expect(inputs.interestRate).toBe(6.875);
    expect(inputs.creditScore).toBe(740);
    expect(inputs.zip3).toBe('787');
    expect(inputs.zip).toBeUndefined();
    expect(inputs.email).toBeUndefined();

    const serialized = JSON.stringify(row);
    expect(serialized).not.toContain('111111');
    expect(serialized).not.toContain('90210');
    expect(serialized).not.toContain('78701');
    expect(serialized).not.toContain('203.0.113.9');
    expect(serialized).not.toContain('198.51.100.20');
    expect(serialized).not.toContain('SecretAgent');
    expect(serialized).not.toContain('person@example.com');
    expect(serialized).not.toContain('1999-01-01');
    expect(createClient).toHaveBeenCalledTimes(1);
    const [url, key] = createClient.mock.calls[0];
    expect(url).toBe('https://example.supabase.co');
    expect(key).toBe('service-role-test-key');
    expect(key).not.toBe('anon-test-key');
    expect(JSON.stringify(createClient.mock.calls)).not.toContain('anon-test-key');
  });

  it('skips the insert when the service role key is missing', async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = '';
    const res = await post({
      calculator_slug: 'mortgage-cost',
      source: 'site',
      inputs: { homePrice: 450_000 },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(insert).not.toHaveBeenCalled();
    expect(createClient).not.toHaveBeenCalled();
  });

  it('stores a sanitized embed hostname and nulls the domain for loan-officer events', async () => {
    const embed = await post({
      calculator_slug: 'pmi',
      source: 'embed',
      referring_domain: 'https://www.Broker-Site.com/tools/pmi?ref=secret',
      inputs: { homePrice: 450_000, creditScore: 760, downPaymentPercent: 10 },
    });
    expect(embed.status).toBe(200);
    const embedRow = insertedRow();
    expect(embedRow.referring_domain).toBe('broker-site.com');
    expect(embedRow.inputs).toMatchObject({
      homePrice: 450_000,
      creditScore: 760,
      downPaymentPercent: 10,
    });

    insert.mockClear();
    await post({
      calculator_slug: 'pmi',
      source: 'lo',
      referring_domain: 'https://www.Broker-Site.com/lo/casey',
      inputs: { homePrice: 451_000 },
    });
    const loRow = insertedRow();
    expect(loRow.source).toBe('lo');
    expect(loRow.referring_domain).toBeNull();
    expect(loRow.inputs.homePrice).toBe(450_000);
  });

  it('ignores invalid slugs and still returns success', async () => {
    const res = await post({
      calculator_slug: 'not-a-calculator',
      source: 'site',
      inputs: { homePrice: 450_000 },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(insert).not.toHaveBeenCalled();
  });

  it('drops an oversized body without inserting', async () => {
    const body = JSON.stringify({
      calculator_slug: 'pmi',
      source: 'site',
      inputs: { notes: 'x'.repeat(CALCULATOR_EVENT_MAX_BODY_BYTES) },
    });
    expect(body.length).toBeGreaterThan(CALCULATOR_EVENT_MAX_BODY_BYTES);
    const res = await post(body);
    expect(res.status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
  });

  it('swallows insert failures without logging the payload', async () => {
    insert.mockResolvedValueOnce({ error: { message: 'homePrice 456789 zip 78701' } });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const res = await post({
        calculator_slug: 'va',
        source: 'site',
        inputs: { homePrice: 456_789, zip: '78701' },
      });
      expect(res.status).toBe(200);
      expect(errorSpy).not.toHaveBeenCalled();
      expect(logSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      logSpy.mockRestore();
    }
  });
});

function sqlStatements(sql: string): string[] {
  const withoutComments = sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  return withoutComments
    .split(';')
    .map((statement) => statement.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

describe('calculator event logging stays first-party', () => {
  const route = readFileSync(path.join(root, 'app/api/calculator-events/route.ts'), 'utf8');
  const serviceRole = readFileSync(path.join(root, 'lib/supabase/serviceRole.ts'), 'utf8');
  const hook = readFileSync(path.join(root, 'lib/hooks/useCalculatorUsageLog.ts'), 'utf8');
  const layout = readFileSync(path.join(root, 'components/mui/CalculatorLayout.tsx'), 'utf8');
  const emailForm = readFileSync(path.join(root, 'components/EmailResultsForm.tsx'), 'utf8');
  const sendResults = readFileSync(path.join(root, 'app/api/send-results/route.ts'), 'utf8');

  it('does not read IP, cookies, the query string, or third-party analytics', () => {
    for (const source of [route, hook]) {
      expect(source).not.toMatch(/x-forwarded-for|x-real-ip|cf-connecting-ip|user-agent|searchParams|dataLayer|gtag|trackEvent/i);
      expect(source).not.toMatch(/console\.(log|error|info|debug|warn)/);
    }
    expect(route).not.toMatch(/request\.url|cookies\(/);
    expect(hook).toContain("fetch('/api/calculator-events'");
    expect(hook).toContain("method: 'POST'");
    expect(hook).toContain("credentials: 'omit'");
    expect(hook).toContain('CALCULATOR_USAGE_LOG_DEBOUNCE_MS = 3000');
    expect(hook).not.toContain('lib/analytics');
    expect(layout).toContain('useCalculatorUsageLog');
    expect(layout).toContain("trackEvent(isEmbed ? 'embed_calculator_used' : 'calculator_used'");
    expect(emailForm).not.toContain('calculator-events');
    expect(sendResults).not.toContain('calculator_events');
    expect(sendResults).not.toContain('bucketCalculatorInputs');
    expect(hook).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(hook).not.toContain('serviceRole');
    expect(layout).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(route).toContain('createServiceRoleClient');
    expect(route).not.toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    expect(serviceRole).toContain('process.env.SUPABASE_SERVICE_ROLE_KEY');
    expect(serviceRole).not.toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    expect(serviceRole).not.toMatch(/NEXT_PUBLIC_SUPABASE_SERVICE_ROLE/);
  });
});

describe('calculator_events SQL', () => {
  const schema = readFileSync(path.join(root, 'lib/supabase/schema.sql'), 'utf8');
  const standalone = readFileSync(path.join(root, 'lib/supabase/calculator-events.sql'), 'utf8').trim();
  const section = schema.slice(schema.indexOf('CREATE TABLE IF NOT EXISTS calculator_events'));

  it('is in the canonical schema and the paste-in script', () => {
    expect(schema).toContain(standalone);
    expect(section).toContain('event_date DATE NOT NULL DEFAULT CURRENT_DATE');
    expect(section).toContain("source IN ('site', 'embed', 'lo')");
    expect(section).toContain('calculator_events_date_slug_idx');
    expect(section).toContain('calculator_events_calculator_slug_idx');
    expect(section).toContain('ON calculator_events (event_date, calculator_slug)');
    expect(section).toContain('ON calculator_events (calculator_slug)');
    expect(section).toContain('ENABLE ROW LEVEL SECURITY');
    expect(section).not.toMatch(/FOR SELECT/);
    expect(section).not.toMatch(/FOR UPDATE/);
    expect(section).not.toMatch(/FOR DELETE/);
    expect(section).not.toContain('GRANT INSERT ON TABLE calculator_events TO anon, authenticated');
    expect(section).not.toContain('GRANT SELECT ON TABLE calculator_events');
    expect(section).toContain('GRANT ALL ON TABLE calculator_events TO service_role');
    expect(section).toContain('GRANT ALL ON SEQUENCE calculator_events_id_seq TO service_role');
    expect(section).toContain('REVOKE ALL ON TABLE calculator_events FROM PUBLIC, anon, authenticated');
    expect(section).toContain('REVOKE ALL ON SEQUENCE calculator_events_id_seq FROM PUBLIC, anon, authenticated');
    expect(section).toContain('DROP POLICY IF EXISTS "Allow anonymous insert calculator events"');
    expect(section).toContain('calculator_events_set_event_date');
    expect(section).toContain("cron.unschedule('purge-calculator-events-24mo')");
    expect(section).toContain("'purge-calculator-events-24mo'");
    expect(section).toContain("'0 7 * * *'");
    expect(section).toContain("event_date < (CURRENT_DATE - INTERVAL '24 months')");
    expect(section).not.toContain('created_at');
    expect(section).not.toMatch(/\buser_agent\b/);
    expect(section).not.toMatch(/\bip_address\b/);

    const check = section.match(
      /CONSTRAINT calculator_events_slug_check CHECK \(\s*calculator_slug IN \(\s*([^)]+)\)/
    );
    if (!check) throw new Error('missing calculator slug check');
    const slugs = [...check[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
    expect(slugs).toEqual([...EMBED_CALCULATOR_SLUGS]);
  });

  it('grants anon and authenticated no INSERT on calculator_events', () => {
    for (const sql of [standalone, section]) {
      const statements = sqlStatements(sql);
      const grants = statements.filter((statement) => /^GRANT\b/i.test(statement));
      const revokes = statements.filter((statement) => /^REVOKE\b/i.test(statement));

      expect(grants).toEqual([
        'GRANT ALL ON TABLE calculator_events TO service_role',
        'GRANT ALL ON SEQUENCE calculator_events_id_seq TO service_role',
      ]);
      for (const grant of grants) {
        expect(grant).not.toMatch(/\banon\b|\bauthenticated\b|\bPUBLIC\b/);
      }
      expect(revokes).toEqual(
        expect.arrayContaining([
          'REVOKE ALL ON TABLE calculator_events FROM PUBLIC, anon, authenticated',
          'REVOKE ALL ON SEQUENCE calculator_events_id_seq FROM PUBLIC, anon, authenticated',
        ])
      );
      expect(statements.some((statement) => /^CREATE POLICY\b/i.test(statement))).toBe(false);
      expect(statements.some((statement) => /^GRANT\b/i.test(statement) && /\bINSERT\b/i.test(statement))).toBe(
        false
      );
      expect(
        statements.some(
          (statement) =>
            /^GRANT\b/i.test(statement) && /\b(anon|authenticated|PUBLIC)\b/.test(statement)
        )
      ).toBe(false);
    }
  });
});
