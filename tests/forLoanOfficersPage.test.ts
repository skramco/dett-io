import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { staticPageLastUpdated } from '../lib/seo/contentDates';
import { LO_SUPPLIED_STATE_NOTE, NOT_A_COMMITMENT_LINE, TECHNOLOGY_LINE } from '../lib/lo/compliance';

const root = path.join(__dirname, '..');

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

describe('for loan officers landing page', () => {
  const page = read('app/for-loan-officers/page.tsx');
  const layout = read('app/for-loan-officers/layout.tsx');
  const image = read('app/for-loan-officers/opengraph-image.tsx');
  const sitemap = read('app/sitemap.ts');
  const footer = read('components/mui/Footer.tsx');
  const copy = [page, layout, image].join('\n');

  it('is indexable, in the sitemap, and linked from the site footer', () => {
    expect(staticPageLastUpdated['/for-loan-officers']).toBe('2026-11-30');
    expect(sitemap).toContain("staticPageLastUpdated['/for-loan-officers']");
    expect(sitemap).toContain('/for-loan-officers');
    expect(sitemap).not.toMatch(/\/lo(?:\/|\*|'|"|`)/);
    expect(footer).toContain("label: 'For loan officers'");
    expect(footer).toContain("href: '/for-loan-officers'");
    expect(layout).toContain('https://dett.io/for-loan-officers');
    expect(layout).toContain('index: true');
    expect(layout).toContain('follow: true');
    expect(layout).not.toContain('index: false');
    expect(layout).toContain("type: 'website'");
    expect(layout).toContain("card: 'summary_large_image'");
  });

  it('explains the offering and wires the calls to action', () => {
    expect(page).toContain('A co-branded page of free');
    expect(page).toContain('affordability-first');
    expect(page).toContain('dett.io/lo/your-name');
    expect(page).toContain('Create your page');
    expect(page).toContain('href="/lo/start"');
    expect(page).toContain('See an example');
    expect(page).toContain('href="/lo/casey-rivera"');
    expect(page).toContain('How it works');
    expect(page).toContain('Sign in and claim your link');
    expect(page).toContain('Add your profile and pick calculators');
    expect(page).toContain('Get NMLS-verified and publish');
    expect(page).toContain('Your photo, logo and brand color');
    expect(page).toContain('Call, Email and Get pre-approved buttons');
    expect(page).toContain('Save and share for borrowers');
    expect(page).toContain('Opt-in lead delivery by email');
    expect(page).toContain('Embeddable "Powered by Dett.io"');
    expect(page).toContain('Simple monthly plan');
    expect(page).toContain('data-pricing-slot="ENG-612"');
    expect(page).toContain('Pages publish only after NMLS verification.');
    expect(page).toContain('{LO_SUPPLIED_STATE_NOTE}');
    expect(page).toContain('{TECHNOLOGY_LINE}');
    expect(page).toContain('{NOT_A_COMMITMENT_LINE}');
    expect(page).toContain('https://www.nmlsconsumeraccess.org/');
    expect(page).not.toContain('<form');
    expect(page).not.toContain('fetch(');
    expect(LO_SUPPLIED_STATE_NOTE).toContain('supplied by the loan officer');
    expect(TECHNOLOGY_LINE).toContain('a d/b/a of Knowe LLC');
    expect(TECHNOLOGY_LINE).toContain('is not a lender');
    expect(NOT_A_COMMITMENT_LINE).toContain('not a commitment to lend');
  });

  it('shows no prices and makes no guarantees', () => {
    expect(copy).not.toMatch(/\$\s*\d/);
    expect(copy).not.toMatch(/\b\d+(?:\.\d+)?\s*(?:\/\s*(?:mo|month|yr|year)|per month|a month)\b/i);
    expect(copy).not.toMatch(
      /guarantee|guaranteed|you are approved|you qualify|pre-?qualif|will close|closing time|best rate|lowest rate|lock in a rate/i,
    );
    expect(copy).not.toMatch(/[—–]/);
    expect(page).not.toContain('SAMPLE_BASE');
    expect(page).not.toContain('editorPlan');
  });
});
