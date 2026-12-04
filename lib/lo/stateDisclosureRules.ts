/**
 * Per-state advertising disclosure rules for loan officer pages and flyers.
 *
 * NOT LEGAL ADVICE. This table is an engineering summary of state advertising
 * rules, built from the primary sources cited on each entry (statutes and
 * regulator rules), read in December 2026. It needs compliance review
 * (Sentinel) before anyone relies on it, and it must be re-checked when a
 * state changes its rules. When a rule is unclear, the entry asks for more
 * information rather than less.
 *
 * How it is used: lib/lo/stateFooter.ts turns a rule plus the loan officer's
 * fields into one footer line per state. If a rule needs a field the loan
 * officer has not entered (a state license number, for example), no line is
 * produced and the page cannot publish until the field is filled in.
 *
 * Every state line always includes the company name with its NMLS ID and the
 * loan officer's name with their NMLS ID. The page footer also always shows
 * "For licensing information, go to: www.nmlsconsumeraccess.org."
 *
 * review:
 *   'primary'  : the advertising rule was read at the cited source.
 *   'baseline' : no state-specific advertising content rule was confirmed yet.
 *                The line uses the baseline (company and individual NMLS IDs,
 *                which the SAFE Act state laws require on advertisements in
 *                most states). Sentinel should confirm these.
 */

export type StateLicenseFieldKey = 'license_type' | 'license_number' | 'individual_license_number' | 'company_website';

export interface StateLicenseTypeOption {
  id: string;
  label: string;
  /**
   * Status sentence for the company, used in place of a generic one.
   * {company}, {number} and {individualNumber} are filled in.
   */
  phrase: string;
  /** Needs the company license number. */
  needsNumber?: boolean;
  /** Needs the loan officer's own state license number. */
  needsIndividualNumber?: boolean;
  /** Extra sentence after the line, such as a broker statement. */
  extra?: string;
}

export interface StateDisclosureRule {
  code: string;
  regulator: string;
  /** The loan officer must choose one. Used when the required wording depends on license type. */
  licenseTypes?: readonly StateLicenseTypeOption[];
  /** Company state license number is required. Ignored when licenseTypes is set. */
  licenseNumber?: { label: string; help: string };
  /** Sentence about the company license, with {number}. Ignored when licenseTypes is set. */
  licensePhrase?: string;
  /** Office address must appear in the line (uses the profile address). */
  officeAddress?: boolean;
  /** Business phone must appear in the line (uses the profile phone). */
  businessPhone?: boolean;
  /** Company website must appear if the company has one. Optional field. */
  companyWebsite?: boolean;
  /** NMLS ID shown as "NMLS ID # 123 (www.nmlsconsumeraccess.org)". */
  nmlsWithConsumerAccess?: boolean;
  /** Temporary-authority sentence for this state. {name} and {state} are filled in. Never says licensed. */
  temporaryAuthorityPhrase?: string;
  review: 'primary' | 'baseline';
  sources: readonly { label: string; url: string }[];
  /** What the rule says and what still needs a compliance check. */
  notes: string;
}

const NMLS_BASELINE_NOTE =
  'No state-specific advertising wording confirmed yet. Uses company and individual NMLS IDs. Sentinel to confirm.';

function baseline(code: string, regulator: string, sources: StateDisclosureRule['sources'] = []): StateDisclosureRule {
  return { code, regulator, review: 'baseline', sources, notes: NMLS_BASELINE_NOTE };
}

export const STATE_DISCLOSURE_RULES: Readonly<Record<string, StateDisclosureRule>> = {
  AL: baseline('AL', 'Alabama State Banking Department'),
  AK: baseline('AK', 'Alaska Division of Banking and Securities'),
  AZ: {
    code: 'AZ',
    regulator: 'Arizona Department of Insurance and Financial Institutions',
    licenseNumber: {
      label: 'Arizona license number',
      help: 'Your company Arizona mortgage banker or broker license number, as issued by the department.',
    },
    licensePhrase: 'Arizona License #{number}.',
    review: 'primary',
    sources: [
      { label: 'A.R.S. 6-977 (displaying and using license number)', url: 'https://www.azleg.gov/ars/6/00977.htm' },
      { label: 'A.R.S. 6-909 (mortgage broker prohibited acts)', url: 'https://www.azleg.gov/ars/6/00909.htm' },
    ],
    notes:
      'A.R.S. 6-977(B) requires the license name and license number in advertisements of commercial mortgage bankers. The residential mortgage banker and broker articles were not confirmed to have the same text. We ask for the license number to be safe. Sentinel to confirm.',
  },
  AR: baseline('AR', 'Arkansas Securities Department'),
  CA: {
    code: 'CA',
    regulator: 'California DFPI or Department of Real Estate',
    licenseTypes: [
      {
        id: 'crmla',
        label: 'DFPI: California Residential Mortgage Lending Act (CRMLA)',
        phrase:
          'Licensed by the Department of Financial Protection and Innovation under the California Residential Mortgage Lending Act.',
      },
      {
        id: 'cfl',
        label: 'DFPI: California Financing Law (CFL)',
        phrase: 'Loans made or arranged pursuant to a California Financing Law license.',
      },
      {
        id: 'dre',
        label: 'Department of Real Estate (DRE) broker',
        phrase:
          'Real estate broker, California Department of Real Estate, DRE license #{number}. {name}, DRE license #{individualNumber}.',
        needsNumber: true,
        needsIndividualNumber: true,
      },
    ],
    review: 'primary',
    sources: [
      {
        label: '10 CCR 1950.204.3 (CRMLA licensure statement)',
        url: 'https://regulations.justia.com/states/california/title-10/chapter-3/subchapter-11-5/article-5/section-1950-204-3',
      },
      { label: '10 CCR 1550 (CFL advertising)', url: 'https://www.law.cornell.edu/regulations/california/10-CCR-1550' },
      {
        label: 'Cal. Bus. & Prof. Code 10140.6 (DRE license ID and NMLS ID)',
        url: 'https://law.justia.com/codes/california/code-bpc/division-4/part-1/chapter-3/article-1/section-10140-6/',
      },
      {
        label: 'Cal. Bus. & Prof. Code 10236.4 (DRE broker license number in ads)',
        url: 'https://law.justia.com/codes/california/code-bpc/division-4/part-1/chapter-3/article-5/section-10236-4',
      },
    ],
    notes:
      'CRMLA: any licensure reference must be only the 1950.204.3(b) statement. The published rule text still names the Department of Business Oversight; we use the current department name. CFL: 1550(a) statement plus the NMLS unique identifier. DRE: 10140.6 requires a designation that the licensee does acts that need a real estate license, the licensee name and license ID, and the MLO NMLS ID; 10236.4 requires the broker license number. Sentinel to confirm the CRMLA department name and the DRE designation wording.',
  },
  CO: {
    code: 'CO',
    regulator: 'Colorado Division of Real Estate, Board of Mortgage Loan Originators',
    businessPhone: true,
    review: 'primary',
    sources: [
      {
        label: '4 CCR 725-3, Rule 5.1 (advertising)',
        url: 'https://www.law.cornell.edu/regulations/colorado/title-4/agency-725/division-3/chapter-5',
      },
    ],
    notes:
      'Rule 5.1.B: the NMLS registration number of at least one responsible party, the mortgage company name, and the business phone number of the responsible party, clearly and conspicuously.',
  },
  CT: {
    code: 'CT',
    regulator: 'Connecticut Department of Banking',
    review: 'primary',
    sources: [
      {
        label: 'Conn. Gen. Stat. 36a-498d (unique identifier; advertising)',
        url: 'https://law.justia.com/codes/connecticut/2019/title-36a/chapter-668/section-36a-498d/',
      },
    ],
    notes:
      'Company and individual NMLS unique identifiers clearly shown on all advertisements, including websites. Advertising may say the person is licensed in Connecticut but may not claim state endorsement. Read from the 2019 code; Sentinel to confirm no later change.',
  },
  DE: baseline('DE', 'Delaware Office of the State Bank Commissioner'),
  DC: baseline('DC', 'DC Department of Insurance, Securities and Banking'),
  FL: {
    code: 'FL',
    regulator: 'Florida Office of Financial Regulation',
    review: 'primary',
    sources: [
      { label: 'Fla. Stat. ch. 494 (494.00165 advertising)', url: 'https://www.flsenate.gov/Laws/Statutes/2025/Chapter494/All' },
    ],
    notes:
      'Ch. 494 restricts misleading ads (494.00165) but no name, license number or NMLS content rule was found in the parts read. Baseline NMLS IDs used. Parts II and III were not fully read.',
  },
  GA: {
    code: 'GA',
    regulator: 'Georgia Department of Banking and Finance',
    temporaryAuthorityPhrase:
      '{name} has temporary authority to operate in Georgia while a Georgia license application is pending, and does not yet hold a Georgia license.',
    review: 'primary',
    sources: [
      {
        label: 'Ga. Comp. R. & Regs. 80-11-1-.02 (advertising requirements)',
        url: 'https://www.law.cornell.edu/regulations/georgia/Ga-Comp-R-Regs-R-80-11-1-.02',
      },
    ],
    notes:
      '80-11-1-.02(c): name and unique identifier of the licensee as on record with the Department. 80-11-1-.02(i): a temporary-authority originator must state they have temporary authority to operate in Georgia and are not licensed, with an application pending.',
  },
  HI: baseline('HI', 'Hawaii Division of Financial Institutions'),
  ID: baseline('ID', 'Idaho Department of Finance'),
  IL: {
    code: 'IL',
    regulator: 'Illinois Department of Financial and Professional Regulation',
    review: 'primary',
    sources: [
      {
        label: '38 Ill. Adm. Code 1050.940 (advertising requirements)',
        url: 'https://www.ilga.gov/ftp/JCAR/AdminCode/038/038010500H09400R.html',
      },
    ],
    notes:
      'Licensee NMLS ID, plus the MLO NMLS ID when an MLO is advertised, and for electronic media the phrase "For licensing information, go to: www.nmlsconsumeraccess.org." The page footer always shows that phrase.',
  },
  IN: baseline('IN', 'Indiana Department of Financial Institutions'),
  IA: baseline('IA', 'Iowa Division of Banking'),
  KS: {
    code: 'KS',
    regulator: 'Kansas Office of the State Bank Commissioner',
    review: 'primary',
    sources: [{ label: 'K.S.A. 9-2208(c)', url: 'https://law.justia.com/codes/kansas/chapter-9/article-22/section-9-2208/' }],
    notes: 'Ads directed at Kansas residents, including on the internet, must show the licensee name and license number or unique identifier. The NMLS ID satisfies the "or".',
  },
  KY: baseline('KY', 'Kentucky Department of Financial Institutions'),
  LA: baseline('LA', 'Louisiana Office of Financial Institutions'),
  ME: baseline('ME', 'Maine Bureau of Consumer Credit Protection'),
  MD: {
    code: 'MD',
    regulator: 'Maryland Office of Financial Regulation',
    review: 'primary',
    sources: [
      {
        label: 'COMAR 09.03.09.09 (MLO advertising)',
        url: 'https://regulations.justia.com/states/maryland/title-09/subtitle-03/chapter-09-03-09/section-09-03-09-09',
      },
      {
        label: 'COMAR 09.03.06.06 (licensee advertising)',
        url: 'https://regulations.justia.com/states/maryland/title-09/subtitle-03/chapter-09-03-06/section-09-03-06-06',
      },
    ],
    notes: "Employer name (or approved trade name), the MLO's NMLS ID, and the licensee NMLS ID in every ad. No address required.",
  },
  MA: {
    code: 'MA',
    regulator: 'Massachusetts Division of Banks',
    licenseTypes: [
      { id: 'lender', label: 'Mortgage Lender license', phrase: 'Massachusetts Mortgage Lender License #{number}.', needsNumber: true },
      { id: 'broker', label: 'Mortgage Broker license', phrase: 'Massachusetts Mortgage Broker License #{number}.', needsNumber: true },
      {
        id: 'lender_broker',
        label: 'Mortgage Lender and Broker licenses',
        phrase: 'Massachusetts Mortgage Lender and Mortgage Broker License #{number}.',
        needsNumber: true,
      },
    ],
    review: 'primary',
    sources: [{ label: '209 CMR 42.14 (license disclosure)', url: 'https://www.law.cornell.edu/regulations/massachusetts/209-CMR-42-14' }],
    notes: '"A Licensee shall also disclose the type and number of its license(s) in all advertisements."',
  },
  MI: {
    code: 'MI',
    regulator: 'Michigan Department of Insurance and Financial Services',
    review: 'primary',
    sources: [{ label: 'MCL 445.1672a', url: 'https://www.legislature.mi.gov/documents/mcl/pdf/MCL-445-1672A.pdf' }],
    notes: '445.1672a bars false or misleading ads. No name or ID content rule in that section. Baseline NMLS IDs used. Other sections not read.',
  },
  MN: {
    code: 'MN',
    regulator: 'Minnesota Department of Commerce',
    review: 'primary',
    sources: [{ label: 'Minn. Stat. 58.13', url: 'https://www.revisor.mn.gov/statutes/cite/58.13' }],
    notes: '58.13 bars deceptive ads and unavailable terms. No content rule for names or IDs found there. Baseline NMLS IDs used.',
  },
  MS: baseline('MS', 'Mississippi Department of Banking and Consumer Finance'),
  MO: baseline('MO', 'Missouri Division of Finance'),
  MT: baseline('MT', 'Montana Division of Banking and Financial Institutions'),
  NE: baseline('NE', 'Nebraska Department of Banking and Finance'),
  NV: {
    ...baseline('NV', 'Nevada Division of Mortgage Lending', [
      { label: 'NRS 645B.189 (advertising)', url: 'https://nevada.public.law/statutes/nrs_645b.189' },
    ]),
    notes:
      'NRS 645B.189 covers investor solicitations and defers to Commissioner regulations. NAC 645B.240 (representation as licensed; advertisements) was not read and may require more. Sentinel to check before Nevada pages publish.',
  },
  NH: baseline('NH', 'New Hampshire Banking Department'),
  NJ: {
    code: 'NJ',
    regulator: 'New Jersey Department of Banking and Insurance',
    review: 'primary',
    sources: [{ label: 'N.J.A.C. 3:15-8.2', url: 'https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-3-15-8-2' }],
    notes:
      'The licensee NMLS ID shown conspicuously in all advertisements, including electronic. Verbal ads for a loan must say first or second mortgage; not applicable to this page.',
  },
  NM: baseline('NM', 'New Mexico Financial Institutions Division'),
  NY: {
    code: 'NY',
    regulator: 'New York State Department of Financial Services',
    licenseTypes: [
      { id: 'banker', label: 'Licensed Mortgage Banker', phrase: 'Licensed Mortgage Banker, NYS Department of Financial Services.' },
      {
        id: 'broker',
        label: 'Registered Mortgage Broker',
        phrase: 'Registered Mortgage Broker, NYS Department of Financial Services.',
        extra: 'Mortgage brokers may not make loans. Loans are arranged with third-party lenders.',
      },
    ],
    officeAddress: true,
    review: 'primary',
    sources: [{ label: 'N.Y. Banking Law 595-a(2)', url: 'https://nysenate.gov/legislation/laws/BNK/595-A' }],
    notes:
      '595-a(2)(a): name and an office address matching the DFS record. (b): "licensed mortgage banker" or "registered mortgage broker" or similar words. (d): broker ads must say brokers may not make loans. 3 NYCRR Part 38 advertising sections were not read; Sentinel to confirm.',
  },
  NC: {
    ...baseline('NC', 'North Carolina Commissioner of Banks', [
      {
        label: 'N.C. Gen. Stat. 53-244.107 (unique identifier shown)',
        url: 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_53/GS_53-244.107.html',
      },
    ]),
    notes: 'G.S. 53-244.107 requires the NMLS unique identifier clearly shown on advertisements. Confirmed from the statute title and a secondary summary only.',
  },
  ND: baseline('ND', 'North Dakota Department of Financial Institutions'),
  OH: {
    code: 'OH',
    regulator: 'Ohio Division of Financial Institutions',
    officeAddress: true,
    review: 'primary',
    sources: [{ label: 'Ohio Admin. Code 1301:8-7-07', url: 'https://www.law.cornell.edu/regulations/ohio/Ohio-Admin-Code-1301-8-7-07' }],
    notes:
      '(A)(1)-(4): registrant name as on its certificate, its registration number and NMLS ID (or NMLS ID only under (B)), the licensee name, license number and NMLS ID (or NMLS ID only under (C)), and the registrant office address as on its certificate.',
  },
  OK: baseline('OK', 'Oklahoma Department of Consumer Credit'),
  OR: {
    code: 'OR',
    regulator: 'Oregon Division of Financial Regulation',
    review: 'primary',
    sources: [{ label: 'OAR 441-870-0080', url: 'https://law.cornell.edu/regulations/oregon/Or-Admin-Code-SS-441-870-0080' }],
    notes:
      '(2): the Oregon license number, or the company name, or an assumed business name on file. The company name satisfies it. (1)(p)-(s): the MLO NMLS ID wherever an MLO is named.',
  },
  PA: {
    code: 'PA',
    regulator: 'Pennsylvania Department of Banking and Securities',
    review: 'primary',
    sources: [
      { label: '7 Pa.C.S. 6121(14)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/07/00.061.021.000..HTM' },
      { label: '10 Pa. Code 46.2', url: 'https://law.cornell.edu/regulations/pennsylvania/10-Pa-Code-SS-46-2' },
    ],
    notes: 'The mortgage originator NMLS ID clearly displayed on advertisements. No company license number or phrase found.',
  },
  RI: {
    code: 'RI',
    regulator: 'Rhode Island Department of Business Regulation',
    licenseTypes: [
      { id: 'lender', label: 'Lender license', phrase: 'Rhode Island Licensed Lender.' },
      { id: 'broker', label: 'Loan Broker license', phrase: 'Rhode Island Licensed Loan Broker.' },
    ],
    review: 'primary',
    sources: [
      { label: 'R.I. Gen. Laws 19-14.10-21', url: 'https://webserver.rilegislature.gov/Statutes/TITLE19/19-14.10/19-14.10-21.htm' },
      { label: '230-RICR-40-10-2.5(J)', url: 'https://www.law.cornell.edu/regulations/rhode-island/230-RICR-40-10-2.5' },
    ],
    notes: 'Originator name and NMLS ID on advertisements and websites. Licensees use words substantially similar to "Rhode Island Licensed Lender" or "Rhode Island Licensed Loan Broker".',
  },
  SC: baseline('SC', 'South Carolina State Board of Financial Institutions'),
  SD: baseline('SD', 'South Dakota Division of Banking'),
  TN: {
    ...baseline('TN', 'Tennessee Department of Financial Institutions', [
      {
        label: 'Tenn. Code 45-13-301',
        url: 'https://law.justia.com/codes/tennessee/2021/title-45/chapter-13/part-3/section-45-13-301/',
      },
    ]),
    notes: '45-13-301 has no ad content rule. 45-13-303 was not read. Baseline NMLS IDs used.',
  },
  TX: {
    code: 'TX',
    regulator: 'Texas Department of Savings and Mortgage Lending',
    companyWebsite: true,
    review: 'primary',
    sources: [
      { label: '7 TAC 56.203 (advertising)', url: 'https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-203' },
      { label: '7 TAC 56.200 (required disclosures)', url: 'https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200' },
    ],
    notes:
      '56.203(c): the mortgage company name and NMLS ID, the company website address if it has one, and the sponsored originator name and NMLS ID. 56.200(c) requires the SML consumer notice on each company website; the page footer shows it when Texas is selected. Sentinel to confirm the notice wording matches the current SML form.',
  },
  UT: baseline('UT', 'Utah Division of Real Estate'),
  VT: {
    code: 'VT',
    regulator: 'Vermont Department of Financial Regulation',
    review: 'primary',
    sources: [{ label: '8 V.S.A. 2244', url: 'https://legislature.vermont.gov/statutes/section/08/073/02244' }],
    notes: 'Company and originator NMLS IDs clearly shown on advertisements, including websites.',
  },
  VA: {
    code: 'VA',
    regulator: 'Virginia State Corporation Commission, Bureau of Financial Institutions',
    nmlsWithConsumerAccess: true,
    review: 'primary',
    sources: [{ label: '10VAC5-160-60', url: 'https://law.lis.virginia.gov/admincode/title10/agency5/chapter160/section60/' }],
    notes:
      '(A)(1): the name as on the license. (A)(2): "NMLS ID #" followed immediately by the identifier, with the NMLS Consumer Access address, for example "NMLS ID # 999999 (www.nmlsconsumeraccess.org)".',
  },
  WA: {
    code: 'WA',
    regulator: 'Washington Department of Financial Institutions',
    review: 'primary',
    sources: [
      {
        label: 'WAC 208-620-630',
        url: 'https://lawfilesext.leg.wa.gov/Law/WACArchive/2024/htm/WAC%20208%20-620%20%20CHAPTER/WAC%20208%20-620%20-630.htm',
      },
    ],
    notes: 'Advertising restrictions only (rates, APR, free claims). No name or ID content rule there. Baseline NMLS IDs used.',
  },
  WV: baseline('WV', 'West Virginia Division of Financial Institutions'),
  WI: baseline('WI', 'Wisconsin Department of Financial Institutions'),
  WY: baseline('WY', 'Wyoming Division of Banking'),
};

/**
 * Texas SML consumer notice for websites (7 TAC 56.200(c), formerly 80.200(b)
 * and 81.200(c)). Text follows the SML figure for 7 TAC 80.200(b):
 * https://www.sml.texas.gov/wp-content/uploads/2021/07/rmlo_80_200_b_recovery_fund_notice.pdf
 * The current 56.200(c) form is posted at
 * https://www.sml.texas.gov/download/mortgage-company-complaint-recovery-fund-notice
 * (updated December 6, 2024). Sentinel to compare the wording with that form.
 */
export const TEXAS_SML_NOTICE =
  "Consumers wishing to file a complaint against a company or a residential mortgage loan originator should complete and send a complaint form to the Texas Department of Savings and Mortgage Lending, 2601 North Lamar, Suite 201, Austin, Texas 78705. Complaint forms and instructions may be obtained from the Department's website at www.sml.texas.gov. A toll-free consumer hotline is available at 1-877-276-5550. The Department maintains a Recovery Fund to make payments of certain actual out of pocket damages sustained by borrowers caused by acts of licensed residential mortgage loan originators. A written application for reimbursement from the Recovery Fund must be filed with and investigated by the Department prior to the payment of a claim. For more information about the Recovery Fund, please consult the Department's website at www.sml.texas.gov.";

/** Shown next to the NMLS ID where a state asks for it (Virginia). Text only, never fetched. */
export const NMLS_CONSUMER_ACCESS_HOST = 'www.nmlsconsumeraccess.org';

export function stateDisclosureRule(code: string): StateDisclosureRule {
  return STATE_DISCLOSURE_RULES[code] ?? baseline(code, 'State regulator');
}
