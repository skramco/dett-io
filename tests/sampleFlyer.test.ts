import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { toNavCalculators } from '../lib/lo/calculatorNav';
import { flyerSaleLabel, isDemoFlyer } from '../lib/lo/flyer';
import { SAMPLE_FLYER, SAMPLE_FLYER_PICKS, sampleFlyerProfile, sampleLinkNote } from '../lib/lo/sampleFlyer';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

describe('sample property flyer', () => {
  it('uses only made-up contacts and photos hosted on the site', () => {
    const profile = sampleFlyerProfile();
    for (const phone of [profile.phone, SAMPLE_FLYER.realtor?.phone]) expect(phone).toMatch(/^\d{3}-555-01\d{2}$/);
    for (const email of [profile.email, SAMPLE_FLYER.realtor?.email]) expect(email).toMatch(/@example\.com$/);
    expect(profile.canShare).toBe(false);
    expect(SAMPLE_FLYER.photos.length).toBeGreaterThan(3);
    for (const photo of SAMPLE_FLYER.photos) expect(existsSync(path.join(root, 'public', photo))).toBe(true);
    expect(toNavCalculators(SAMPLE_FLYER_PICKS)).toHaveLength(SAMPLE_FLYER_PICKS.length);
  });

  it('is labeled as a sample, while real flyers still say for sale', () => {
    expect(isDemoFlyer(SAMPLE_FLYER)).toBe(true);
    expect(flyerSaleLabel(SAMPLE_FLYER)).toBe('SAMPLE, NOT FOR SALE');
    expect(flyerSaleLabel({ mlsNumber: '2245187' })).toBe('FOR SALE');
    expect(flyerSaleLabel({ mlsNumber: null })).toBe('FOR SALE');
  });

  it('stops contact links but lets site links through', () => {
    const profile = sampleFlyerProfile();
    for (const href of [profile.phoneHref, profile.emailHref, profile.nmlsUrl, profile.companyNmlsUrl, profile.apply?.url]) {
      expect(sampleLinkNote(href ?? '')).toBeTruthy();
    }
    for (const href of ['/privacy', '#run-your-numbers', '/sample-flyer/print']) expect(sampleLinkNote(href)).toBeNull();
  });

  it('stays out of search and is linked from the loan officer and Realtor pages', () => {
    expect(read('app/sample-flyer/layout.tsx')).toContain('index: false');
    expect(read('app/sitemap.ts')).not.toContain('sample-flyer');
    expect(read('app/for-loan-officers/page.tsx')).toContain('SAMPLE_FLYER_PATH');
    expect(read('app/realtors/page.tsx')).toContain('SAMPLE_FLYER_PATH');
  });
});
