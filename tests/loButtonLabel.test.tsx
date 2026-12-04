import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContactActions } from '../components/lo/ContactActions';
import {
  DEFAULT_PREAPPROVAL_LABEL,
  PREAPPROVAL_BANNED_WORDS,
  PREAPPROVAL_LABEL_OPTIONS,
  parsePreapprovalLabel,
  preapprovalLabel,
  preapprovalLabelText,
  preapprovalNotice,
} from '../lib/lo/preapprovalLabel';
import type { ApplyButton } from '../lib/lo/display';
import { draftPatchFromBody } from '../lib/lo/auth/slugClaim';

const root = path.join(__dirname, '..');

describe('apply button text', () => {
  it('accepts only the six labels on the list and defaults to Start your application', () => {
    expect(PREAPPROVAL_LABEL_OPTIONS.map((option) => preapprovalLabelText(option.id, 'Demo Home Loans'))).toEqual([
      'Start your application',
      'Apply now',
      'Apply with Demo Home Loans',
      'Get pre-approved',
      'Get prequalified',
      'Talk with me about a loan',
    ]);
    expect(parsePreapprovalLabel('  Apply   now ')).toEqual({ ok: true, value: 'apply_now' });
    expect(parsePreapprovalLabel('get_preapproved')).toEqual({ ok: true, value: 'get_preapproved' });
    expect(parsePreapprovalLabel('')).toEqual({ ok: true, value: null });
    expect(parsePreapprovalLabel(null)).toEqual({ ok: true, value: null });
    expect(parsePreapprovalLabel(DEFAULT_PREAPPROVAL_LABEL)).toEqual({ ok: true, value: null });
    expect(preapprovalLabel(null)).toBe('Start your application');
    expect(DEFAULT_PREAPPROVAL_LABEL).toBe('Start your application');
  });

  it('refuses free text, including wording that promises an outcome', () => {
    for (const bad of ['Start my application', 'Guaranteed approval', 'Instant pre-approval', "You're approved", 'No credit check', 'Lowest rate today', 'Apply <b>now</b>']) {
      expect(parsePreapprovalLabel(bad).ok, bad).toBe(false);
    }
    // An old free-text value never reaches the page.
    expect(preapprovalLabel('Start my application')).toBe('Start your application');
    // No option uses a banned word, except the two approval labels themselves.
    for (const option of PREAPPROVAL_LABEL_OPTIONS) {
      const text = option.text.replace('Get pre-approved', '');
      expect(PREAPPROVAL_BANNED_WORDS.test(text), option.id).toBe(false);
    }
  });

  it('validates the label on save', () => {
    expect(draftPatchFromBody({ preapproval_label: 'Apply now' })).toMatchObject({ ok: true, patch: { preapproval_label: 'apply_now' } });
    expect(draftPatchFromBody({ preapproval_label: 'Guaranteed approval' })).toMatchObject({ ok: false });
  });

  it('shows the label and the notice under the button', () => {
    const apply: ApplyButton = {
      url: 'https://apply.example.com/start',
      label: 'Apply now',
      notice: preapprovalNotice('apply_now', ['TX']),
      linkNote: "Opens on Demo Mortgage LLC's site.",
    };
    const html = renderToStaticMarkup(<ContactActions phoneHref={null} emailHref={null} apply={apply} />);
    expect(html).toContain('Apply now');
    expect(html).toContain('Applying is not an approval or a commitment to lend.');
    expect(html).toContain('Opens on Demo Mortgage LLC&#x27;s site.');
  });

  it('always writes the label, and the SQL limits the column to the list', () => {
    const editor = readFileSync(path.join(root, 'lib/lo/editor.ts'), 'utf8');
    expect(editor).toContain('preapproval_label: form.preapproval_label,');
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-compliance-review.sql'), 'utf8');
    expect(sql).toContain('lo_profiles_preapproval_label_choice');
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
