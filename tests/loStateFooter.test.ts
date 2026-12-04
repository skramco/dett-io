import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { STATE_DISCLOSURE_RULES, TEXAS_SML_BANKER_NOTICE, TEXAS_SML_NOTICE, stateDisclosureRule } from '../lib/lo/stateDisclosureRules';
import {
  compactStateFooter,
  generateStateDisclosures,
  licensedInSentence,
  missingStateFields,
  texasNoticeFor,
  parseStateLicenseInfo,
  stateDisclosureText,
  stateFieldRequirements,
  type StateFooterInput,
} from '../lib/lo/stateFooter';
import { US_LICENSE_STATES } from '../lib/lo/states';
import { generatedDisclosures } from '../lib/lo/auth/claim';
import { equalHousingLogoSrc } from '../lib/lo/compliance';

const root = path.join(__dirname, '..');

const base: StateFooterInput = {
  full_name: 'Casey Demo',
  company_legal_name: 'Fictional Harbor Mortgage LLC',
  company_dba: null,
  company_nmls_id: '0000002',
  individual_nmls_id: '0000001',
  address: '100 Sample Street, Austin, TX 78701',
  phone: '512-555-0100',
  temporary_authority_states: [],
  state_license_info: {},
};

describe('state disclosure rules table', () => {
  it('has a rule for every state and DC, each with a regulator', () => {
    for (const state of US_LICENSE_STATES) {
      const rule = STATE_DISCLOSURE_RULES[state.code];
      expect(rule, state.code).toBeDefined();
      expect(rule.code).toBe(state.code);
      expect(rule.regulator.length).toBeGreaterThan(3);
    }
    expect(Object.keys(STATE_DISCLOSURE_RULES)).toHaveLength(51);
  });

  it('cites an https source for every reviewed state', () => {
    for (const rule of Object.values(STATE_DISCLOSURE_RULES)) {
      if (rule.review !== 'primary') continue;
      expect(rule.sources.length, rule.code).toBeGreaterThan(0);
      for (const source of rule.sources) expect(source.url, rule.code).toMatch(/^https:\/\//);
    }
  });

  it('keeps copy free of em dashes and banned phrases, and flags it as not legal advice', () => {
    const files = ['lib/lo/stateDisclosureRules.ts', 'lib/lo/stateFooter.ts', 'components/lo/editor/LicensingFields.tsx'];
    for (const file of files) {
      const source = readFileSync(path.join(root, file), 'utf8');
      expect(source, file).not.toContain('—');
      expect(source.toLowerCase(), file).not.toContain('plain english');
    }
    expect(readFileSync(path.join(root, 'lib/lo/stateDisclosureRules.ts'), 'utf8')).toContain('NOT LEGAL ADVICE');
  });

  it('builds a line for every state that needs nothing extra', () => {
    for (const state of US_LICENSE_STATES) {
      const fields = stateFieldRequirements(state.code, undefined).filter((field) => field.required);
      const line = stateDisclosureText(base, state.code);
      if (fields.length === 0) {
        expect(line, state.code).toContain('Fictional Harbor Mortgage LLC (NMLS ID');
        expect(line, state.code).toContain('Casey Demo (NMLS ID');
        expect(line!.length).toBeLessThanOrEqual(500);
      } else {
        expect(line, state.code).toBeNull();
      }
    }
  });

  it('never calls a temporary-authority state licensed', () => {
    for (const state of US_LICENSE_STATES) {
      const input = { ...base, temporary_authority_states: [state.code] };
      const line = stateDisclosureText(input, state.code);
      if (line) expect(line.toLowerCase(), state.code).not.toContain('licensed in');
    }
  });
});

describe('states that need more than NMLS IDs', () => {
  it('requires the Arizona license number before Arizona gets a line', () => {
    expect(missingStateFields(base, 'AZ')).toEqual(['Company Arizona license number']);
    expect(generateStateDisclosures(base, ['TX', 'AZ'])).not.toHaveProperty('AZ');
    const line = stateDisclosureText({ ...base, state_license_info: { AZ: { license_number: '#BK-0901234' } } }, 'AZ');
    expect(line).toContain('Arizona License #BK-0901234.');
  });

  it('uses the California wording for the chosen license type', () => {
    expect(missingStateFields(base, 'CA')).toEqual(['California license type']);
    const crmla = stateDisclosureText({ ...base, state_license_info: { CA: { license_type: 'crmla' } } }, 'CA');
    expect(crmla).toContain('Licensed by the Department of Financial Protection and Innovation under the California Residential Mortgage Lending Act.');
    expect(crmla).not.toContain('licensed in California');
    const dre = { ...base, state_license_info: { CA: { license_type: 'dre' } } };
    expect(missingStateFields(dre, 'CA')).toEqual(['California company license number', 'Your California license number']);
    const dreLine = stateDisclosureText(
      { ...base, state_license_info: { CA: { license_type: 'dre', license_number: '01234567', individual_license_number: '02345678' } } },
      'CA',
    );
    expect(dreLine).toContain('DRE license #01234567');
    expect(dreLine).toContain('Casey Demo, DRE license #02345678.');
  });

  it('adds the office address for New York and Ohio, and the broker statement in New York', () => {
    const ny = stateDisclosureText({ ...base, state_license_info: { NY: { license_type: 'broker' } } }, 'NY');
    expect(ny).toContain('Registered Mortgage Broker, NYS Department of Financial Services.');
    expect(ny).toContain('Fictional Harbor Mortgage LLC arranges mortgage loans with third-party providers and does not fund mortgage loans.');
    expect(ny).toContain('Office: 100 Sample Street, Austin, TX 78701.');
    expect(missingStateFields({ ...base, address: '' }, 'OH')).toEqual(['Office address']);
    // The company contact line is on every page, so every state needs the address and phone.
    expect(missingStateFields({ ...base, address: '', phone: '' }, 'FL')).toEqual(['Office address', 'Phone']);
  });

  it('shows the license type and number in Massachusetts and the Virginia NMLS format', () => {
    expect(
      stateDisclosureText({ ...base, state_license_info: { MA: { license_type: 'lender', license_number: 'MC1234' } } }, 'MA'),
    ).toContain('Massachusetts Mortgage Lender License #MC1234.');
    expect(stateDisclosureText(base, 'VA')).toContain('NMLS ID # 0000002 (www.nmlsconsumeraccess.org)');
  });

  it('asks for the Texas license type and adds the website only when entered', () => {
    expect(missingStateFields(base, 'TX')).toEqual(['Texas license type']);
    const company = { ...base, state_license_info: { TX: { license_type: 'mortgage_company' } } };
    expect(stateDisclosureText(company, 'TX')).not.toContain('Website');
    expect(stateDisclosureText(company, 'TX')).toContain('licensed in Texas');
    expect(
      stateDisclosureText({ ...base, state_license_info: { TX: { license_type: 'mortgage_company', company_website: 'example.com' } } }, 'TX'),
    ).toContain('Website: example.com.');
    expect(TEXAS_SML_NOTICE).toContain('1-877-276-5550');
    expect(TEXAS_SML_NOTICE).toContain('COMPLAINT AGAINST A MORTGAGE COMPANY OR RESIDENTIAL MORTGAGE LOAN ORIGINATOR LICENSED IN TEXAS');
    expect(TEXAS_SML_NOTICE).not.toMatch(/recovery fund/i);
    expect(texasNoticeFor(company, ['TX'])).toBe(TEXAS_SML_NOTICE);
    expect(texasNoticeFor({ state_license_info: { TX: { license_type: 'mortgage_banker' } } }, ['TX'])).toBe(TEXAS_SML_BANKER_NOTICE);
    expect(texasNoticeFor(company, ['FL'])).toBeNull();
  });
});

describe('compact footer', () => {
  it('writes the company and NMLS IDs once and groups the states', () => {
    const input = {
      ...base,
      temporary_authority_states: ['FL'],
      state_license_info: { AZ: { license_number: 'BK-1' }, CA: { license_type: 'crmla' }, TX: { license_type: 'mortgage_company' } },
    };
    const footer = compactStateFooter(input, ['TX', 'AZ', 'CA', 'FL', 'CO', 'GA']);
    expect(footer).not.toBeNull();
    expect(footer!.identity).toBe('Fictional Harbor Mortgage LLC (NMLS ID #0000002). Casey Demo (NMLS ID #0000001).');
    // AZ, CA and CO have their own licensure sentence, so they stay out of the generic one.
    expect(footer!.licensedIn).toEqual(['Texas', 'Georgia']);
    expect(licensedInSentence(footer!.name, footer!.licensedIn)).toBe('Casey Demo is licensed in Texas and Georgia.');
    expect(footer!.temporaryIn).toEqual(['Florida']);
    expect(footer!.contact).toEqual(['Fictional Harbor Mortgage LLC, 100 Sample Street, Austin, TX 78701, 512-555-0100.']);
    expect(footer!.stateNotes.map((note) => note.code)).toEqual(['AZ', 'CA', 'CO']);
    expect(compactStateFooter(base, ['AZ'])).toBeNull();
  });
});

describe('saved license details', () => {
  it('keeps only known fields for selected states', () => {
    const parsed = parseStateLicenseInfo(
      {
        az: { license_number: ' BK-1 ', evil: '<script>' },
        CA: { license_type: 'nope' },
        TX: { company_website: 'example.com' },
        NY: { license_type: 'banker' },
      },
      ['AZ', 'CA', 'NY'],
    );
    expect(parsed).toEqual({ ok: true, value: { AZ: { license_number: 'BK-1' }, NY: { license_type: 'banker' } } });
    expect(parseStateLicenseInfo({ AZ: { license_number: 'x'.repeat(41) } }, ['AZ']).ok).toBe(false);
    expect(parseStateLicenseInfo({ AZ: { license_number: '<b>' } }, ['AZ']).ok).toBe(false);
    expect(parseStateLicenseInfo([], ['AZ']).ok).toBe(false);
  });

  it('regenerates lines on the server and ignores typed text', () => {
    const lines = generatedDisclosures({
      ...base,
      licensed_states: ['TX', 'AZ'],
      state_license_info: { TX: { license_type: 'mortgage_company' } },
      state_disclosures: { TX: 'Typed', AZ: 'Typed' },
    } as unknown as Parameters<typeof generatedDisclosures>[0]);
    expect(lines.TX).toContain('licensed in Texas');
    expect(lines).not.toHaveProperty('AZ');
  });
});

describe('equal housing logos', () => {
  it('serves both logos from the repo, never a hotlink', () => {
    for (const variant of ['lender', 'opportunity'] as const) {
      const src = equalHousingLogoSrc(variant);
      expect(src).toMatch(/^\/compliance\/equal-housing-(lender|opportunity)\.svg$/);
      const svg = readFileSync(path.join(root, 'public', src), 'utf8');
      expect(svg).toContain('<svg');
      expect(svg).toContain('fheo400.eps');
      expect(svg).not.toMatch(/<image|href=/);
    }
    expect(stateDisclosureRule('ZZ').review).toBe('baseline');
  });
});
