import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createShareId,
  isShareId,
  leadConsentText,
  leadFieldsFromConsent,
  leadOptInLabel,
  mailtoShareHref,
  publicShareUrl,
  sanitizeShareInputs,
  smsShareHref,
  takeRateLimitSlot,
} from '../lib/lo/share';

const root = path.join(__dirname, '..');

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

describe('saved calculator links', () => {
  it('builds an unguessable id of at least 8 characters', () => {
    const id = createShareId(new Uint8Array(12).fill(7));
    expect(id.length).toBeGreaterThanOrEqual(8);
    expect(isShareId(id)).toBe(true);
    expect(isShareId('short')).toBe(false);
    expect(isShareId('has space!')).toBe(false);
    expect(publicShareUrl('casey-rivera', id)).toBe(`https://dett.io/lo/casey-rivera/r/${id}`);
  });

  it('keeps only calculator inputs', () => {
    expect(
      sanitizeShareInputs({
        annualIncome: 120000,
        interestRate: 6.5,
        state: 'TX',
        extra: { email: 'visitor@example.com' },
      }),
    ).toBeNull();
    expect(sanitizeShareInputs({ annualIncome: 120000, state: 'TX' })).toEqual({
      annualIncome: 120000,
      state: 'TX',
    });
    expect(sanitizeShareInputs(['nope'])).toBeNull();
  });

  it('stores a lead only when the box is checked and the fields are usable', () => {
    expect(
      leadFieldsFromConsent({
        consent: false,
        name: 'Ada',
        email: 'ada@example.com',
        phone: '512-555-0100',
      }),
    ).toBeNull();
    expect(
      leadFieldsFromConsent({
        consent: true,
        name: ' Ada ',
        email: 'ada@example.com',
        phone: '',
      }),
    ).toEqual({ name: 'Ada', email: 'ada@example.com', phone: null });
    expect(
      leadFieldsFromConsent({
        consent: true,
        name: 'Ada',
        email: 'not an email',
        phone: null,
      }),
    ).toBeNull();
    expect(leadOptInLabel('Casey Rivera')).toContain('Nothing is shared with Casey Rivera unless you check this box.');
    expect(leadConsentText('Casey Rivera', 'Harbor Home Loans')).toContain('This is not an application.');
  });

  it('uses the visitor mail and messaging apps for Email me and Text', () => {
    const url = 'https://dett.io/lo/casey-rivera/r/abcdefgh';
    expect(mailtoShareHref(url, 'Comfortable home price: $450,000')).toMatch(/^mailto:\?/);
    expect(smsShareHref(url, 'Comfortable home price: $450,000')).toMatch(/^sms:\?/);
    expect(mailtoShareHref(url, 'Estimate')).not.toContain('resend');
  });

  it('rate limits a key inside the window', () => {
    const buckets = new Map<string, number[]>();
    expect(takeRateLimitSlot(buckets, '1.1.1.1', 2, 1000, 0)).toBe(true);
    expect(takeRateLimitSlot(buckets, '1.1.1.1', 2, 1000, 10)).toBe(true);
    expect(takeRateLimitSlot(buckets, '1.1.1.1', 2, 1000, 20)).toBe(false);
    expect(takeRateLimitSlot(buckets, '1.1.1.1', 2, 1000, 2000)).toBe(true);
  });
});

describe('save and share wiring', () => {
  it('checks consent before storing a lead and does not add the page to the sitemap', () => {
    const lead = read('app/api/lo/result-lead/route.ts');
    const share = read('app/api/lo/share/route.ts');
    const sheet = read('components/lo/ShareSheet.tsx');
    const page = read('app/lo/[slug]/r/[id]/page.tsx');
    const sitemap = read('app/sitemap.ts');

    expect(lead.indexOf('leadFieldsFromConsent')).toBeLessThan(lead.indexOf("from('lo_result_leads')"));
    expect(lead).toContain('RESEND_API_KEY');
    expect(share).toContain("from('lo_shared_results')");
    expect(share).not.toContain('lo_result_leads');
    expect(sheet).toContain('useState(false)');
    expect(sheet).toContain('checked={optIn}');
    expect(sheet).toContain('window.print()');
    expect(sheet).not.toContain('jspdf');
    expect(sheet).toContain('navigator.share');
    expect(page).toContain('index: false');
    expect(page).toContain('follow: false');
    expect(page).toContain("model.kind !== 'public'");
    expect(sitemap).not.toMatch(/\/lo(?:\/|\*|'|"|`)/);
  });

  it('puts both tables in schema.sql and the standalone paste file', () => {
    const standalone = read('lib/supabase/lo-share.sql');
    const schema = read('lib/supabase/schema.sql');
    for (const sql of [standalone, schema]) {
      expect(sql).toContain('CREATE TABLE IF NOT EXISTS lo_shared_results');
      expect(sql).toContain('CREATE TABLE IF NOT EXISTS lo_result_leads');
      expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
      expect(sql).toContain('GRANT ALL ON TABLE lo_shared_results TO service_role');
      expect(sql).toContain('GRANT ALL ON TABLE lo_result_leads TO service_role');
      expect(sql).toContain('GRANT SELECT ON TABLE lo_result_leads TO authenticated');
      expect(sql).not.toContain('GRANT INSERT ON TABLE lo_result_leads TO anon');
      expect(sql).not.toContain('GRANT SELECT ON TABLE lo_result_leads TO anon');
    }
  });
});
