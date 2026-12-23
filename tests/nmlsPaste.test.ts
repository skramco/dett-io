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

// Fictional record in the current NMLS layout (header and columns match a real Dec 2026 paste).
const CURRENT = [
  'Regulator\tLicense Name\tLicense #\tStatus\tAuth. to Conduct Business\tOrig. Issue Date\tStatus Date\tRenewed Through\tSponsor Start (Fictional Co #1)',
  'Arizona\tLoan Originator License\tLO-0000001\tApproved\tYes\t02/17/2022\t02/17/2022\t2027\t01/18/2022',
  'California - DFPI\tMortgage Loan Originator License\tCA-DBO0000001\tApproved\tYes\t01/09/2020\t12/09/2026\t2027\t01/09/2020',
  'Colorado\tMortgage Loan Originator License\tNone\tTemporary Authority\tYes\t—\t11/28/2026\tNone\t11/20/2026',
  'Illinois\tMortgage Loan Originator License\t031.0000001\tApproved\tYes\t11/23/2026\t11/23/2026\t2027\t11/20/2026',
  'Indiana-DFI\tMortgage Loan Originator License\t00001\tApproved\tYes\t05/02/2025\t05/20/2025\t2027\t05/20/2025',
  'Oregon\tMortgage Loan Originator License\tNone\tApproved\tYes\t12/30/2024\t12/30/2024\t2027\t11/08/2024',
  'South Dakota\tMortgage Loan Originator License\t0000001.MLO\tApproved\tYes\t11/23/2026\t11/23/2026\t2027\t11/20/2026',
  'Texas - SML\tMortgage Loan Originator\tNone\tApproved\tYes\t03/17/2022\t03/17/2022\t2027\t01/18/2022',
  'Utah\tMortgage Loan Originator License\t0000001\tTerminated - Ended Sponsorship\tNo\t01/01/2020\t01/01/2024\t2023\t01/01/2020',
].join('\n');

describe('parseNmlsLicensePaste: current NMLS layout', () => {
  it('reads each column, treating None as no number', () => {
    const rows = parseNmlsLicensePaste(CURRENT);
    expect(rows.map((row) => [row.code, row.active, row.licenseNumber, row.temporaryAuthority])).toEqual([
      ['AZ', true, 'LO-0000001', false],
      ['CA', true, 'CA-DBO0000001', false],
      ['CO', true, null, true],
      ['IL', true, '031.0000001', false],
      ['IN', true, '00001', false],
      ['OR', true, null, false],
      ['SD', true, '0000001.MLO', false],
      ['TX', true, null, false],
      ['UT', false, '0000001', false],
    ]);
    expect(rows[2]).toMatchObject({ status: 'Temporary Authority', authorized: true, regulator: 'Colorado' });
  });

  it('fills the editor form from it', () => {
    const empty: NmlsFillForm = { licensed_states: [], temporary_authority_states: [], state_license_info: {} };
    const { form, summary } = applyNmlsPaste(empty, parseNmlsLicensePaste(CURRENT), 'individual');
    expect(form.licensed_states).toEqual(['AZ', 'CA', 'CO', 'IL', 'IN', 'OR', 'SD', 'TX']);
    expect(form.temporary_authority_states).toEqual(['CO']);
    expect(form.state_license_info.CA).toEqual({ individual_license_number: 'CA-DBO0000001' });
    expect(summary.inactive).toEqual([{ code: 'UT', reason: 'Terminated - Ended Sponsorship' }]);
  });
});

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
