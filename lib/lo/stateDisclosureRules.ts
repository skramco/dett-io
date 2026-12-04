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
 *   'primary'  : the advertising rule was read at the cited source (Sentinel
 *                confidence P, Dec 3 2026 review).
 *   'baseline' : the rule was read only from a secondary source, or not
 *                re-checked, or not confirmed (Sentinel confidence S, R or U).
 *                The line uses the baseline (company and individual NMLS IDs).
 *                Sentinel to confirm these.
 *
 * Every page and flyer also always shows the company contact line
 * ("{company}, {office address}, {phone}."), so a state that needs the office
 * address or phone is met everywhere.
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
  /** The license number is optional (shown only when entered). */
  licenseNumberOptional?: boolean;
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
  /** A state-prescribed licensure sentence exists; never also use the generic "is licensed in" wording. */
  ownLicensureSentence?: boolean;
  /** Link to the company's NMLS Consumer Access page must be on the page. */
  consumerAccessLink?: boolean;
  /** Joint ads with real estate licensees only if each pays a pro rata share. */
  jointAdProRata?: boolean;
  /** External links must say the user is leaving the site. */
  leavingSiteNotice?: boolean;
  /** State cannot be selected until a website approval is confirmed by admin. */
  websiteApprovalRequired?: boolean;
  /** Pre-approval wording needs the conditions sentence. */
  preapprovalConditions?: boolean;
  /** Pre-approval wording needs "THIS IS NOT A LOAN APPROVAL" in 14-point bold. */
  preapprovalNotice14pt?: boolean;
  /** Texas SML website notice; text chosen by license type (texasSmlNotice). */
  smlNotice?: boolean;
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

/** Sentinel read the primary text and found nothing beyond the NMLS IDs. */
function primaryBaseline(code: string, regulator: string, source: { label: string; url: string }, notes: string): StateDisclosureRule {
  return { code, regulator, review: 'primary', sources: [source], notes };
}

/** Secondary, re-checked or unconfirmed reading. Baseline line; Sentinel to confirm. */
function unconfirmed(code: string, regulator: string, source: { label: string; url: string } | null, notes: string): StateDisclosureRule {
  return { code, regulator, review: 'baseline', sources: source ? [source] : [], notes: `${notes} Sentinel to confirm.` };
}

export const STATE_DISCLOSURE_RULES: Readonly<Record<string, StateDisclosureRule>> = {
  AL: primaryBaseline('AL', 'Alabama State Banking Department', { label: 'Ala. Code 5-26-20', url: 'https://law.justia.com/codes/alabama/title-5/chapter-26/section-5-26-20/' }, 'None beyond NMLS IDs.'),
  AK: primaryBaseline('AK', 'Alaska Division of Banking and Securities', { label: 'AS 06.60.325; 3 AAC 14.510(2)', url: 'https://www.akleg.gov/basis/statutes.asp#06.60.325' }, 'Complete licensee name and any other NMLS name; NMLS IDs.'),
  AZ: {
    code: 'AZ',
    regulator: 'Arizona Department of Insurance and Financial Institutions',
    licenseNumber: {
      label: 'Company Arizona license number',
      help: "Your employer's Arizona mortgage banker or broker license number.",
    },
    licensePhrase: 'Arizona License #{number}.',
    ownLicensureSentence: true,
    review: 'primary',
    sources: [
      { label: 'A.R.S. 6-991.02(N) (loan originator advertising)', url: 'https://www.azleg.gov/ars/6/00991-02.htm' },
      { label: 'A.R.S. 6-943(N) (mortgage banker advertising)', url: 'https://www.azleg.gov/ars/6/00943.htm' },
    ],
    notes: 'LO ads need employer name, employer license number, employer approval and LO NMLS ID.',
  },
  AR: {
    code: 'AR',
    regulator: 'Arkansas Securities Department',
    officeAddress: true,
    businessPhone: true,
    review: 'primary',
    sources: [
      { label: 'Ark. Code 23-39-510', url: 'https://securities.arkansas.gov/wp-content/uploads/2025/12/Fair-Mortgage-Lending-Act-2025.pdf' },
    ],
    notes: 'Full name, address and telephone number of the licensee in all solicitations and advertisements; unique identifier shown.',
  },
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
    ownLicensureSentence: true,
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
      'CRMLA: any licensure reference must be only the 1950.204.3(b) statement. The published rule text still names the Department of Business Oversight; we use the current department name. CFL: 1550(a) statement plus the NMLS unique identifier. DRE: 10140.6 requires a designation that the licensee does acts that need a real estate license, the licensee name and license ID, and the MLO NMLS ID; 10236.4 requires the broker license number. No other reference to California licensure anywhere on the page. Sentinel to confirm the CRMLA department name and the DRE designation wording.',
  },
  CO: {
    code: 'CO',
    regulator: 'Colorado Division of Real Estate',
    businessPhone: true,
    licensePhrase: 'Regulated by the Division of Real Estate.',
    ownLicensureSentence: true,
    review: 'primary',
    sources: [{ label: '4 CCR 725-3 Rule 5.1(B)', url: 'https://www.sos.state.co.us/CCR/GenerateRulePdf.do?ruleVersionId=5551' }],
    notes: 'Responsible party NMLS ID, company name, business phone, and the statement.',
  },
  CT: unconfirmed(
    'CT',
    'Connecticut Department of Banking',
    { label: 'Conn. Gen. Stat. 36a-498d', url: 'https://law.justia.com/codes/connecticut/2019/title-36a/chapter-668/section-36a-498d/' },
    'None beyond NMLS IDs; may not claim state endorsement.',
  ),
  DE: primaryBaseline('DE', 'Delaware Office of the State Bank Commissioner', { label: '5 Del. C. 2420; 5 DE Admin. Code 2401 s.21.0, 2101 s.5.4', url: 'https://delcode.delaware.gov/title5/c022/sc02/index.html' }, 'None required. The optional "Licensed by the Delaware State Bank Commissioner" is not added.'),
  DC: primaryBaseline('DC', 'DC Department of Insurance, Securities and Banking', { label: 'D.C. Code 26-1116', url: 'https://code.dccouncil.gov/us/dc/council/code/sections/26-1116' }, 'Use exact names on the license; NMLS IDs.'),
  FL: {
    code: 'FL',
    regulator: 'Florida Office of Financial Regulation',
    review: 'primary',
    sources: [
      { label: 'Fla. Stat. ch. 494 (494.00165 advertising)', url: 'https://www.flsenate.gov/Laws/Statutes/2025/Chapter494/All' },
    ],
    notes: 'None beyond NMLS IDs.',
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
      'Name and NMLS ID as on record with the Department (80-11-1-.02(c)). 80-11-1-.02(i): a temporary-authority originator must state they have temporary authority to operate in Georgia and are not licensed, with an application pending.',
  },
  HI: primaryBaseline('HI', 'Hawaii Division of Financial Institutions', { label: 'HRS 454F-19', url: 'https://www.capitol.hawaii.gov/hrscurrent/Vol10_Ch0436-0474/HRS0454F/HRS_0454F-0019.htm' }, 'None beyond NMLS IDs.'),
  ID: primaryBaseline('ID', 'Idaho Department of Finance', { label: 'Idaho Code 26-31-320', url: 'https://legislature.idaho.gov/statutesrules/idstat/title26/t26ch31/sect26-31-320/' }, 'None beyond NMLS IDs.'),
  IL: {
    code: 'IL',
    regulator: 'Illinois Department of Financial and Professional Regulation',
    review: 'primary',
    sources: [
      {
        label: '38 Ill. Adm. Code 1050.940(a),(b), 1050.950',
        url: 'https://www.ilga.gov/ftp/JCAR/AdminCode/038/038010500H09400R.html',
      },
    ],
    notes:
      'Exact phrase "For licensing information, go to: www.nmlsconsumeraccess.org." (1050.940(a),(b)); the page footer and flyer always show it. Never say rates are approved or set by the State (1050.950).',
  },
  IN: primaryBaseline('IN', 'Indiana Department of Financial Institutions', { label: '750 IAC 9', url: 'https://iar.iga.in.gov/code/2026/750/9' }, 'None found.'),
  IA: unconfirmed('IA', 'Iowa Division of Banking', { label: 'Iowa Admin. Code r. 187-18.18', url: 'https://www.legis.iowa.gov/law/administrativeRules' }, 'None found beyond name and NMLS ID (rule not opened).'),
  KS: unconfirmed(
    'KS',
    'Kansas Office of the State Bank Commissioner',
    { label: 'K.S.A. 9-2208(c)', url: 'https://law.justia.com/codes/kansas/chapter-9/article-22/section-9-2208/' },
    'Licensee name and license number or NMLS ID; the NMLS ID satisfies the "or".',
  ),
  KY: primaryBaseline('KY', 'Kentucky Department of Financial Institutions', { label: 'KRS 286.8-030', url: 'https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=53637' }, 'None beyond NMLS IDs.'),
  LA: unconfirmed('LA', 'Louisiana Office of Financial Institutions', { label: 'La. R.S. 6:1081 et seq.', url: 'https://legis.la.gov/Legis/Law.aspx?d=86266' }, 'None found beyond NMLS IDs (not opened).'),
  ME: unconfirmed('ME', 'Maine Bureau of Consumer Credit Protection', { label: '9-A M.R.S. 13-118', url: 'https://legislature.maine.gov/statutes/9-A/title9-Asec13-118.html' }, 'None beyond NMLS IDs.'),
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
    notes: 'Employer name or approved trade name; MLO NMLS ID; no address needed (COMAR 09.03.09.09(B)(3)).',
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
    ownLicensureSentence: true,
    review: 'primary',
    sources: [{ label: '209 CMR 42.14 (license disclosure)', url: 'https://www.law.cornell.edu/regulations/massachusetts/209-CMR-42-14' }],
    notes: '"A Licensee shall also disclose the type and number of its license(s) in all advertisements."',
  },
  MI: unconfirmed(
    'MI',
    'Michigan Department of Insurance and Financial Services',
    { label: 'MCL 445.1672a', url: 'https://www.legislature.mi.gov/documents/mcl/pdf/MCL-445-1672A.pdf' },
    'None found beyond NMLS IDs.',
  ),
  MN: unconfirmed(
    'MN',
    'Minnesota Department of Commerce',
    { label: 'Minn. Stat. 58.13', url: 'https://www.revisor.mn.gov/statutes/cite/58.13' },
    'None found beyond NMLS IDs.',
  ),
  MS: unconfirmed('MS', 'Mississippi Department of Banking and Consumer Finance', { label: 'Miss. Code 81-18', url: 'https://law.justia.com/codes/mississippi/title-81/chapter-18/' }, 'None confirmed (not opened).'),
  MO: primaryBaseline('MO', 'Missouri Division of Finance', { label: 'RSMo 443.745', url: 'https://revisor.mo.gov/main/OneSection.aspx?section=443.745' }, 'Broker license number or NMLS ID (baseline covers). 20 CSR 1140-30 may require name and office address; the company contact line covers it. 20 CSR 1140-30 not confirmed; Sentinel to confirm.'),
  MT: {
    ...baseline('MT', 'Montana Division of Banking and Financial Institutions'),
    consumerAccessLink: true,
    review: 'primary',
    sources: [{ label: 'ARM 2.59.1759', url: 'https://www.law.cornell.edu/regulations/montana/Mont-Admin-r-2.59.1759' }],
    notes: 'NMLS name and ID; LO ID closely follows name; link to company NMLS Consumer Access page.',
  },
  NE: unconfirmed('NE', 'Nebraska Department of Banking and Finance', { label: 'Neb. Rev. Stat. 45-736', url: 'https://nebraskalegislature.gov/laws/statutes.php?statute=45-736' }, 'NMLS IDs labeled "NMLS #" next to each name.'),
  NV: {
    code: 'NV',
    regulator: 'Nevada Division of Mortgage Lending',
    officeAddress: true,
    businessPhone: true,
    jointAdProRata: true,
    leavingSiteNotice: true,
    review: 'primary',
    sources: [{ label: 'NAC 645B.240', url: 'https://www.law.cornell.edu/regulations/nevada/NAC-645B-240' }],
    notes:
      'Complete licensed names (company on LO ads), address, phone, license number or NMLS ID; joint ads with real estate licensees only with pro rata cost; leaving-site notice on external links. Mark accepted the joint-ad risk on flyers (Dec 2026).',
  },
  NH: {
    code: 'NH',
    regulator: 'New Hampshire Banking Department',
    licensePhrase: 'Licensed by the New Hampshire Banking Department.',
    ownLicensureSentence: true,
    review: 'baseline',
    sources: [{ label: 'RSA 397-A (2013 HB 594)', url: 'https://www.gc.nh.gov/legislation/2013/HB0594.html' }],
    notes: 'Phrase from 2013 enacted bill text; current RSA section to be confirmed. Sentinel to confirm.',
  },
  NJ: {
    code: 'NJ',
    regulator: 'New Jersey Department of Banking and Insurance',
    officeAddress: true,
    businessPhone: true,
    licenseTypes: [
      { id: 'lender', label: 'Residential mortgage lender', phrase: 'Licensed by the N.J. Department of Banking and Insurance.' },
      {
        id: 'broker',
        label: 'Residential mortgage broker',
        phrase: 'Licensed by the N.J. Department of Banking and Insurance.',
        extra: '{company} arranges loans with third-party providers and does not make mortgage loan commitments or fund mortgage loans.',
      },
    ],
    ownLicensureSentence: true,
    review: 'primary',
    sources: [
      { label: 'N.J.A.C. 3:2-1.4(b)', url: 'https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-3-2-1-4' },
      { label: 'N.J.A.C. 3:15-8.2', url: 'https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-3-15-8-2' },
    ],
    notes: 'Name, address, phone and the exact words; broker statement; no "immediate approval" or "immediate closing".',
  },
  NM: primaryBaseline('NM', 'New Mexico Financial Institutions Division', { label: '12.19.8.8(B) NMAC', url: 'https://www.srca.nm.gov/parts/title12/12.019.0008.html' }, 'None beyond NMLS IDs.'),
  NY: {
    code: 'NY',
    regulator: 'New York State Department of Financial Services',
    licenseTypes: [
      { id: 'banker', label: 'Licensed Mortgage Banker', phrase: 'Licensed Mortgage Banker, NYS Department of Financial Services.' },
      {
        id: 'broker',
        label: 'Registered Mortgage Broker',
        phrase: 'Registered Mortgage Broker, NYS Department of Financial Services.',
        extra: '{company} arranges mortgage loans with third-party providers and does not fund mortgage loans.',
      },
    ],
    officeAddress: true,
    websiteApprovalRequired: true,
    ownLicensureSentence: true,
    review: 'primary',
    sources: [
      { label: '3 NYCRR 38.2', url: 'https://www.law.cornell.edu/regulations/new-york/3-NYCRR-38.2' },
      { label: 'N.Y. Banking Law 595-a', url: 'https://nysenate.gov/legislation/laws/BNK/595-A' },
    ],
    notes:
      '595-a(2)(a): name and an office address matching the DFS record. Banker or broker statement; broker statement that it does not fund loans. Blocked until an admin confirms the company DFS website authorization covers the page (DFS guidebooks: S).',
  },
  NC: {
    ...baseline('NC', 'North Carolina Commissioner of Banks'),
    consumerAccessLink: true,
    review: 'primary',
    sources: [
      {
        label: 'G.S. 53-244.107',
        url: 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_53/GS_53-244.107.html',
      },
    ],
    notes: 'Unique identifier on ads and websites; lenders and brokers link to NMLS Consumer Access on their websites.',
  },
  ND: unconfirmed('ND', 'North Dakota Department of Financial Institutions', { label: 'N.D.C.C. 13-10-21', url: 'https://ndlegis.gov/cencode/t13c10.pdf' }, 'None beyond NMLS IDs.'),
  OH: {
    code: 'OH',
    regulator: 'Ohio Division of Financial Institutions',
    officeAddress: true,
    review: 'primary',
    sources: [{ label: 'Ohio Admin. Code 1301:8-7-07', url: 'https://www.law.cornell.edu/regulations/ohio/Ohio-Admin-Code-1301-8-7-07' }],
    notes:
      '(A)(1)-(4): registrant name as on its certificate, its registration number and NMLS ID (or NMLS ID only under (B)), the licensee name, license number and NMLS ID (or NMLS ID only under (C)), and the registrant office address as on its certificate.',
  },
  OK: unconfirmed('OK', 'Oklahoma Department of Consumer Credit', { label: '59 O.S. 2081 et seq.', url: 'https://www.oscn.net/applications/oscn/index.asp?ftdb=STOKST59' }, 'None confirmed (not opened).'),
  OR: {
    code: 'OR',
    regulator: 'Oregon Division of Financial Regulation',
    preapprovalConditions: true,
    review: 'primary',
    sources: [{ label: 'OAR 441-870-0080', url: 'https://law.cornell.edu/regulations/oregon/Or-Admin-Code-SS-441-870-0080' }],
    notes:
      '(2): the Oregon license number, or the company name, or an assumed business name on file. The company name satisfies it. (1)(p)-(s): the MLO NMLS ID wherever an MLO is named. (1)(o): pre-approval wording needs the conditions. (1)(b): rates need an APR, so flyers show none.',
  },
  PA: {
    code: 'PA',
    regulator: 'Pennsylvania Department of Banking and Securities',
    review: 'baseline',
    sources: [
      { label: '7 Pa.C.S. 6121(14)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/07/00.061.021.000..HTM' },
      { label: '10 Pa. Code 46.2', url: 'https://law.cornell.edu/regulations/pennsylvania/10-Pa-Code-SS-46-2' },
    ],
    notes: 'MLO NMLS ID; no company phrase. 7 Pa.C.S. 6121(14) not re-checked. Sentinel to confirm.',
  },
  RI: {
    code: 'RI',
    regulator: 'Rhode Island Department of Business Regulation',
    licenseTypes: [
      { id: 'lender', label: 'Lender license', phrase: 'Rhode Island Licensed Lender.' },
      { id: 'broker', label: 'Loan Broker license', phrase: 'Rhode Island Licensed Loan Broker.' },
    ],
    ownLicensureSentence: true,
    review: 'primary',
    sources: [{ label: '230-RICR-40-10-2.5(J)', url: 'https://www.law.cornell.edu/regulations/rhode-island/230-RICR-40-10-2.5' }],
    notes: 'Originator name and NMLS ID on advertisements and websites. Licensees use words substantially similar to "Rhode Island Licensed Lender" or "Rhode Island Licensed Loan Broker".',
  },
  SC: {
    ...unconfirmed(
      'SC',
      'South Carolina State Board of Financial Institutions',
      { label: 'S.C. Code 37-22', url: 'https://www.scstatehouse.gov/code/t37c022.php' },
      'Industry practice shows the SC license number (for example "MLS-{NMLS}"); requirement not confirmed. Optional field.',
    ),
    licenseNumber: { label: 'South Carolina license number (optional)', help: 'Shown on the footer if you enter it. Leave blank if your company does not use one.' },
    licenseNumberOptional: true,
    licensePhrase: 'South Carolina license #{number}.',
  },
  SD: unconfirmed('SD', 'South Dakota Division of Banking', { label: 'SDCL 54-14', url: 'https://sdlegislature.gov/Statutes/54-14' }, 'None confirmed beyond NMLS IDs; ARSD 20:07:19 not readable.'),
  TN: unconfirmed(
    'TN',
    'Tennessee Department of Financial Institutions',
    { label: 'Tenn. Code 45-13', url: 'https://law.justia.com/codes/tennessee/2021/title-45/chapter-13/' },
    'None beyond NMLS IDs (unique identifier display).',
  ),
  TX: {
    code: 'TX',
    regulator: 'Texas Department of Savings and Mortgage Lending',
    companyWebsite: true,
    smlNotice: true,
    licenseTypes: [
      { id: 'mortgage_company', label: 'Mortgage company (Finance Code ch. 156)', phrase: '' },
      { id: 'mortgage_banker', label: 'Mortgage banker (Finance Code ch. 157)', phrase: '' },
    ],
    review: 'primary',
    sources: [
      { label: '7 TAC 56.203, 56.200(c)', url: 'https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200' },
      { label: '7 TAC 57.203, 57.200(c)', url: 'https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-57-200' },
    ],
    notes:
      'Company name and NMLS ID; company website if any; LO name and NMLS ID. Notice must be the current SML form for the license type (notice text: S). TX stays in the "is licensed in" sentence (empty phrase).',
  },
  UT: unconfirmed('UT', 'Utah Division of Real Estate', { label: 'Utah Admin. Code R162-2c-301a; Utah Code 61-2c-209', url: 'https://adminrules.utah.gov/public/rule/R162-2c/Current%20Rules' }, 'Solicit only in the sponsoring entity name; NMLS IDs.'),
  VT: unconfirmed(
    'VT',
    'Vermont Department of Financial Regulation',
    { label: '8 V.S.A. 2244', url: 'https://legislature.vermont.gov/statutes/section/08/073/02244' },
    'None beyond NMLS IDs.',
  ),
  VA: {
    code: 'VA',
    regulator: 'Virginia State Corporation Commission, Bureau of Financial Institutions',
    nmlsWithConsumerAccess: true,
    preapprovalNotice14pt: true,
    preapprovalConditions: true,
    review: 'primary',
    sources: [{ label: '10VAC5-160-60', url: 'https://law.lis.virginia.gov/admincode/title10/agency5/chapter160/section60/' }],
    notes:
      '(A)(1): the name as on the license. (A)(2): "NMLS ID #" followed immediately by the identifier, with the NMLS Consumer Access address, for example "NMLS ID # 999999 (www.nmlsconsumeraccess.org)". (C)(2): pre-approval notice in at least 14-point bold. Rate statement if any rate (flyers show none).',
  },
  WA: {
    code: 'WA',
    regulator: 'Washington Department of Financial Institutions',
    consumerAccessLink: true,
    review: 'primary',
    sources: [{ label: 'WAC 208-620-622', url: 'https://app.leg.wa.gov/wac/default.aspx?cite=208-620-622' }],
    notes:
      'Company NMLS name, license number and link to company NMLS Consumer Access page on the LO landing page; LO license number closely follows name.',
  },
  WV: unconfirmed('WV', 'West Virginia Division of Financial Institutions', { label: 'W. Va. Code 31-17', url: 'https://code.wvlegislature.gov/31-17/' }, 'Company name and NMLS ID; LO name and NMLS ID (not opened).'),
  WI: primaryBaseline('WI', 'Wisconsin Department of Financial Institutions', { label: 'Wis. Stat. 224.77(1)(sn)', url: 'https://docs.legis.wisconsin.gov/statutes/statutes/224/77' }, 'None beyond NMLS IDs.'),
  WY: unconfirmed('WY', 'Wyoming Division of Banking', { label: 'W.S. 40-23-133', url: 'https://wyoleg.gov/statutes/compress/title40.pdf' }, 'None beyond NMLS IDs.'),
};

/**
 * Texas SML consumer notice for websites (7 TAC 56.200(c), formerly 80.200(b)
 * and 81.200(c)). Text follows the SML figure for 7 TAC 80.200(b):
 * https://www.sml.texas.gov/wp-content/uploads/2021/07/rmlo_80_200_b_recovery_fund_notice.pdf
 * The current 56.200(c) form is posted at
 * https://www.sml.texas.gov/download/mortgage-company-complaint-recovery-fund-notice
 * (updated December 6, 2024). Sentinel to compare the wording with that form.
 */
/** Mortgage company notice (7 TAC 56.200(c)). Kept until Mark supplies the current SML form text. */
export const TEXAS_SML_NOTICE =
  "Consumers wishing to file a complaint against a company or a residential mortgage loan originator should complete and send a complaint form to the Texas Department of Savings and Mortgage Lending, 2601 North Lamar, Suite 201, Austin, Texas 78705. Complaint forms and instructions may be obtained from the Department's website at www.sml.texas.gov. A toll-free consumer hotline is available at 1-877-276-5550. The Department maintains a Recovery Fund to make payments of certain actual out of pocket damages sustained by borrowers caused by acts of licensed residential mortgage loan originators. A written application for reimbursement from the Recovery Fund must be filed with and investigated by the Department prior to the payment of a claim. For more information about the Recovery Fund, please consult the Department's website at www.sml.texas.gov.";

/**
 * Mortgage banker notice (7 TAC 57.200(c)), as published by licensees.
 * Sentinel to confirm against the current SML form.
 */
export const TEXAS_SML_BANKER_NOTICE =
  'TEXAS RESIDENTS: Consumers wishing to file a complaint against a mortgage banker or a licensed mortgage banker residential mortgage loan originator licensed in Texas should send a completed complaint form to the Texas Department of Savings and Mortgage Lending, (SML): 2601 N. Lamar, Suite 201, Austin, Texas 78705; Tel 1-877-276-5550. Information and Forms are available on SML\'s website: www.sml.texas.gov.';

/** The SML notice for the Texas license type the loan officer picked. Null until a type is picked. */
export function texasSmlNotice(licenseType: string | null | undefined): string | null {
  if (licenseType === 'mortgage_banker') return TEXAS_SML_BANKER_NOTICE;
  if (licenseType === 'mortgage_company') return TEXAS_SML_NOTICE;
  return null;
}

/** Shown next to the NMLS ID where a state asks for it (Virginia). Text only, never fetched. */
export const NMLS_CONSUMER_ACCESS_HOST = 'www.nmlsconsumeraccess.org';

export function stateDisclosureRule(code: string): StateDisclosureRule {
  return STATE_DISCLOSURE_RULES[code] ?? baseline(code, 'State regulator');
}
