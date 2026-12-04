import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContactActions } from '../components/lo/ContactActions';
import { DEFAULT_PREAPPROVAL_LABEL, parsePreapprovalLabel, preapprovalLabel } from '../lib/lo/preapprovalLabel';
import { draftPatchFromBody } from '../lib/lo/auth/slugClaim';

const root = path.join(__dirname, '..');

describe('apply button text', () => {
  it('lets the LO change the text and falls back to Get pre-approved', () => {
    expect(parsePreapprovalLabel('  Apply   now ')).toEqual({ ok: true, value: 'Apply now' });
    expect(parsePreapprovalLabel('')).toEqual({ ok: true, value: null });
    expect(parsePreapprovalLabel(null)).toEqual({ ok: true, value: null });
    expect(parsePreapprovalLabel(DEFAULT_PREAPPROVAL_LABEL)).toEqual({ ok: true, value: null });
    expect(preapprovalLabel(null)).toBe('Get pre-approved');
    expect(preapprovalLabel('Start my application')).toBe('Start my application');
  });

  it('refuses wording that promises an outcome, odd characters, or long text', () => {
    for (const bad of [
      'Guaranteed approval',
      'Instant pre-approval',
      "You're approved",
      'No credit check',
      'Lowest rate today',
      'Apply <b>now</b>',
      'Apply now — fast',
      'x'.repeat(31),
    ]) {
      expect(parsePreapprovalLabel(bad).ok, bad).toBe(false);
    }
    // A bad stored value never reaches the page.
    expect(preapprovalLabel('Guaranteed approval')).toBe(DEFAULT_PREAPPROVAL_LABEL);
  });

  it('validates the label on save', () => {
    expect(draftPatchFromBody({ preapproval_label: 'Apply now' })).toMatchObject({ ok: true, patch: { preapproval_label: 'Apply now' } });
    expect(draftPatchFromBody({ preapproval_label: 'Guaranteed approval' })).toMatchObject({ ok: false });
  });

  it('shows the custom text and keeps the not-an-approval note', () => {
    const html = renderToStaticMarkup(
      <ContactActions
        phoneHref={null}
        emailHref={null}
        preapprovalUrl="https://example.com/apply"
        preapprovalLabel="Apply now"
        companyLegalName="Demo Mortgage LLC"
      />,
    );
    expect(html).toContain('Apply now');
    expect(html).not.toContain('Get pre-approved');
    expect(html).toContain('Not an approval or a commitment to lend.');
  });

  it('only writes the column when the LO set a label', () => {
    const editor = readFileSync(path.join(root, 'lib/lo/editor.ts'), 'utf8');
    expect(editor).toContain("...(form.preapproval_label.trim() ? { preapproval_label: form.preapproval_label } : {})");
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-button-label.sql'), 'utf8');
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS preapproval_label TEXT');
  });
});

describe('free plan analytics', () => {
  it('gives every plan its 30-day page visits and keeps the full view paid', () => {
    const loader = readFileSync(path.join(root, 'lib/lo/dashboard.ts'), 'utf8');
    expect(loader).toContain("select('id', { count: 'exact', head: true })");
    expect(loader).toContain("deps.service && !fullAnalytics");
    const dashboard = readFileSync(path.join(root, 'components/lo/dashboard/LoDashboard.tsx'), 'utf8');
    expect(dashboard).toContain('Page visits, last 30 days');
  });
});
