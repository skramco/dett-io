import { describe, expect, it } from 'vitest';
import { applyNmlsPaste, compareNmlsStates, parseNmlsLicensePaste, type NmlsFillForm } from '../lib/lo/nmlsPaste';

// Fictional record, laid out the way a browser copies the NMLS Consumer Access table (tab separated).
const TABBED = [
  'Casey Demo',
  'NMLS ID: 0000001',
  'STATE LICENSES/REGISTRATIONS',
  'Regulator\tLic/Reg Name\tAuthorized to Conduct Business\tConsumer Complaint\tDetails',
  'Arizona\tMortgage Loan Originator License\tYes\tSubmit Complaint\tHide Details',
  'Lic/Reg #:\tLO-1012345\tOriginal Issue Date:\t03/05/2020\tStatus:\tApproved\tStatus Date:\t12/20/2025\tRenewed Through:\t2026',
  'California - DFPI\tMortgage Loan Originator License\tYes\tSubmit Complaint\tView Details',
  'Texas - SML\tResidential Mortgage Loan Originator License\tNo\tSubmit Complaint\tHide Details',
  'Lic/Reg #:\t998877\tStatus:\tTerminated - Ended Sponsorship\tStatus Date:\t01/02/2024',
  'West Virginia\tMortgage Loan Originator License\tYes\tSubmit Complaint\tHide Details',
  'Lic/Reg #:\tMLO-55\tStatus:\tTemporary Authority to Operate\tStatus Date:\t11/01/2026',
  'FEDERAL REGISTRATION',
  'Kansas Bank (should be ignored)',
  'EMPLOYMENT HISTORY',
  'Fictional Harbor Mortgage LLC\tPhoenix, AZ',
].join('\n');

// Same idea with one cell per line, as some browsers paste.
const STACKED = `Regulator
Lic/Reg Name
Authorized to Conduct Business
Arkansas
Mortgage Loan Originator License
Yes
Submit Complaint
Kansas
Mortgage Loan Originator License
No
Submit Complaint
Virginia
Mortgage Loan Originator License
Yes`;

describe('parseNmlsLicensePaste', () => {
  it('reads states, numbers, status and temporary authority from a tabbed paste', () => {
    const rows = parseNmlsLicensePaste(TABBED);
    expect(rows.map((row) => row.code)).toEqual(['AZ', 'CA', 'TX', 'WV']);
    const [az, ca, tx, wv] = rows;
    expect(az).toMatchObject({ active: true, licenseNumber: 'LO-1012345', status: 'Approved', temporaryAuthority: false });
    expect(ca).toMatchObject({ active: true, licenseNumber: null, regulator: 'California - DFPI' });
    expect(tx).toMatchObject({ active: false, authorized: false, licenseNumber: '998877' });
    expect(wv).toMatchObject({ active: true, temporaryAuthority: true, licenseNumber: 'MLO-55' });
  });

  it('does not confuse Arkansas with Kansas or Virginia with West Virginia', () => {
    const rows = parseNmlsLicensePaste(STACKED);
    expect(rows.map((row) => [row.code, row.active])).toEqual([
      ['AR', true],
      ['KS', false],
      ['VA', true],
    ]);
  });

  it('ignores text outside the licenses table', () => {
    const rows = parseNmlsLicensePaste(TABBED);
    expect(rows.find((row) => row.code === 'KS')).toBeUndefined();
  });

  it('returns nothing for unrelated text', () => {
    expect(parseNmlsLicensePaste('hello world\nNMLS ID 123')).toEqual([]);
  });

  it('keeps the active row when a state has two', () => {
    const rows = parseNmlsLicensePaste(
      'California - DRE\tReal Estate Broker\tNo\tStatus: Expired\nCalifornia - DFPI\tMortgage Loan Originator License\tYes\tLic/Reg #: CA-DFPI-1',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ code: 'CA', active: true, licenseNumber: 'CA-DFPI-1' });
  });
});

describe('applyNmlsPaste', () => {
  const form: NmlsFillForm & { other: string } = {
    licensed_states: ['AZ', 'NV'],
    temporary_authority_states: [],
    state_license_info: { AZ: { license_number: '0900001' }, NV: { license_number: '1' } },
    other: 'kept',
  };

  it('individual paste sets states to what NMLS shows active and fills the LO license numbers', () => {
    const { form: next, summary } = applyNmlsPaste(form, parseNmlsLicensePaste(TABBED), 'individual');
    expect(next.licensed_states).toEqual(['AZ', 'CA', 'WV']);
    expect(next.temporary_authority_states).toEqual(['WV']);
    expect(next.state_license_info.AZ).toEqual({ license_number: '0900001', individual_license_number: 'LO-1012345' });
    expect(next.other).toBe('kept');
    expect(summary.removed).toEqual(['NV']);
    expect(summary.inactive).toEqual([{ code: 'TX', reason: 'Terminated - Ended Sponsorship' }]);
    expect(summary.numbers).toEqual(['AZ', 'WV']);
  });

  it('company paste fills company license numbers for selected states only', () => {
    const company = 'Arizona\tMortgage Banker License\tYes\tLic/Reg #: BK-0912345\nUtah\tMortgage Entity\tYes\tLic/Reg #: 123';
    const { form: next, summary } = applyNmlsPaste(form, parseNmlsLicensePaste(company), 'company');
    expect(next.licensed_states).toEqual(['AZ', 'NV']);
    expect(next.state_license_info.AZ).toEqual({ license_number: 'BK-0912345' });
    expect(next.state_license_info.UT).toBeUndefined();
    expect(summary.numbers).toEqual(['AZ']);
  });

  it('changes nothing when the paste has no states', () => {
    const result = applyNmlsPaste(form, [], 'individual');
    expect(result.form).toBe(form);
    expect(result.summary.empty).toBe(true);
  });
});

describe('compareNmlsStates', () => {
  it('flags selected states NMLS does not show and active ones the LO left out', () => {
    const rows = parseNmlsLicensePaste(TABBED);
    expect(compareNmlsStates(['AZ', 'TX', 'WV'], [], rows)).toEqual({
      missingOnNmls: ['TX'],
      notSelected: ['CA'],
      temporaryMismatch: ['WV'],
    });
  });
});
