import { calcHref } from '@/lib/guides/calcHref';
import { calculateDTI, type DTIInputs } from '@/lib/calculators/dti';
import { formatCurrency } from '@/lib/format';

/** Page slug. Also the Clozable utm_content value. */
export const DTI_BEFORE_BUYING_GUIDE_SLUG =
  'what-debt-to-income-ratio-should-i-have-before-buying-a-house';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO = '2026-12-05';
export const DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL = 'December 5, 2026';

export const DTI_BEFORE_BUYING_GUIDE_TITLE =
  'What Debt-to-Income Ratio Should I Have Before Buying a House?';

export const DTI_BEFORE_BUYING_GUIDE_DESCRIPTION =
  'One labeled example household walks a target house payment through front-end and back-end debt-to-income, then shows how paying off the car payment or lowering the card minimum changes the ratios.';

/** CFPB home loan toolkit housing rule of thumb, used as a planning line. */
export const HOUSING_SHARE_LINE = 28;
/** Fannie Mae manual total-DTI maximum before the higher matrix band. */
export const TOTAL_DEBT_SHARE_LINE = 36;
/** Fannie Mae B3-6-02 manual maximum when Eligibility Matrix credit and reserves are met. */
export const FANNIE_MANUAL_HIGHER_BAND = 45;
/** Fannie Mae B3-6-02 maximum for Desktop Underwriter casefiles. */
export const FANNIE_DU_MAXIMUM = 50;
/** HUD Handbook 4000.1 manual matrix when no compensating factors are required. */
export const FHA_MANUAL_HOUSING = 31;
export const FHA_MANUAL_TOTAL = 43;
export const FHA_ONE_FACTOR_HOUSING = 37;
export const FHA_ONE_FACTOR_TOTAL = 47;
export const FHA_TWO_FACTOR_HOUSING = 40;
export const FHA_TWO_FACTOR_TOTAL = 50;
export const FHA_EEH_HOUSING = 33;
export const FHA_EEH_TOTAL = 45;
/** 38 CFR 36.4340 debt-to-income standard. */
export const VA_DTI_STANDARD = 41;
/** Residual-income margin named in 38 CFR 36.4340 for a ratio above the standard. */
export const VA_RESIDUAL_CUSHION_PERCENT = 20;

/**
 * Labeled example household. Income and debts are not the DTI calculator
 * defaults. Every field is passed on the link so those defaults cannot leak in.
 */
export const EXAMPLE_MONTHLY_INCOME = 8_500;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_CAR_PAYMENT = 490;
export const EXAMPLE_STUDENT_LOAN = 275;
export const EXAMPLE_CARD_MINIMUM = 160;
export const EXAMPLE_CARD_MINIMUM_LOWERED = 80;
export const EXAMPLE_MORTGAGE_PAYMENT = 1_800;
export const EXAMPLE_HIGHER_MORTGAGE_PAYMENT = 2_100;
export const EXAMPLE_PROPERTY_TAX_ANNUAL = 3_600;
export const EXAMPLE_INSURANCE_ANNUAL = 1_440;
export const EXAMPLE_MONTHLY_TAX = EXAMPLE_PROPERTY_TAX_ANNUAL / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;

export type DtiScenarioId = 'target' | 'carPaidOff' | 'cardsLowered' | 'higherPayment';

export interface DtiScenario {
  id: DtiScenarioId;
  label: string;
  inputs: DTIInputs;
  href: string;
  frontEnd: number;
  backEnd: number;
  housingCosts: number;
  nonHousingDebts: number;
  totalMonthlyDebts: number;
  remainingIncome: number;
  /** Compared to the calculator's one-decimal display, not the unrounded ratio. */
  fitsHousingLine: boolean;
  fitsTotalDebtLine: boolean;
  /** True only when both planning lines are met. A false row is not the payment to use. */
  fitsBudget: boolean;
}

function baseInputs(overrides: Partial<DTIInputs> = {}): DTIInputs {
  return {
    monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
    mortgagePayment: EXAMPLE_MORTGAGE_PAYMENT,
    propertyTax: EXAMPLE_PROPERTY_TAX_ANNUAL,
    homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
    hoaFees: 0,
    carPayments: EXAMPLE_CAR_PAYMENT,
    studentLoans: EXAMPLE_STUDENT_LOAN,
    creditCardMinimums: EXAMPLE_CARD_MINIMUM,
    personalLoans: 0,
    childSupport: 0,
    otherDebts: 0,
    ...overrides,
  };
}

function scenario(
  id: DtiScenarioId,
  label: string,
  overrides: Partial<DTIInputs> = {}
): DtiScenario {
  const inputs = baseInputs(overrides);
  const result = calculateDTI(inputs);
  const frontEnd = result.details.frontEndDTI as number;
  const backEnd = result.details.backEndDTI as number;
  const fitsHousingLine = frontEnd <= HOUSING_SHARE_LINE;
  const fitsTotalDebtLine = backEnd <= TOTAL_DEBT_SHARE_LINE;

  return {
    id,
    label,
    inputs,
    href: calcHref('dti', { ...inputs }),
    frontEnd,
    backEnd,
    housingCosts: result.details.housingCosts as number,
    nonHousingDebts: result.details.nonHousingDebts as number,
    totalMonthlyDebts: result.details.totalMonthlyDebts as number,
    remainingIncome: result.details.remainingIncome as number,
    fitsHousingLine,
    fitsTotalDebtLine,
    fitsBudget: fitsHousingLine && fitsTotalDebtLine,
  };
}

export const DTI_SCENARIOS: DtiScenario[] = [
  scenario('target', 'Target house payment, current debts'),
  scenario('carPaidOff', 'Same house payment, car payment removed', { carPayments: 0 }),
  scenario('cardsLowered', 'Same house payment, card minimum lowered', {
    creditCardMinimums: EXAMPLE_CARD_MINIMUM_LOWERED,
  }),
  scenario('higherPayment', 'Higher principal and interest, same other debts', {
    mortgagePayment: EXAMPLE_HIGHER_MORTGAGE_PAYMENT,
  }),
];

export function dtiScenario(id: DtiScenarioId): DtiScenario {
  const row = DTI_SCENARIOS.find((item) => item.id === id);
  if (!row) throw new Error(`Missing DTI scenario ${id}`);
  return row;
}

const debtsOnly = calculateDTI(
  baseInputs({
    mortgagePayment: 0,
    propertyTax: 0,
    homeInsurance: 0,
    hoaFees: 0,
  })
);

/** Share of income already committed to the three debts, before any house payment. */
export const DEBTS_ONLY_SHARE = debtsOnly.details.backEndDTI as number;
export const DEBTS_ONLY_AMOUNT = debtsOnly.details.nonHousingDebts as number;

export const DTI_TARGET_HREF = dtiScenario('target').href;
export const DTI_CAR_PAID_OFF_HREF = dtiScenario('carPaidOff').href;

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export const DTI_BEFORE_BUYING_GUIDE_SOURCES = [
  {
    id: 'cfpbDti',
    label: 'Consumer Financial Protection Bureau, what is a debt-to-income ratio?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-why-is-43-the-magic-number-en-1791/',
  },
  {
    id: 'cfpbToolkit',
    label: 'Consumer Financial Protection Bureau, Your home loan toolkit',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_your-home-loan-toolkit_print.pdf',
  },
  {
    id: 'fannieDti',
    label: 'Fannie Mae Selling Guide B3-6-02, debt-to-income ratios (April 2, 2025)',
    href: 'https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios',
  },
  {
    id: 'hudHandbook',
    label: 'HUD, FHA Single Family Housing Policy Handbook 4000.1',
    href: 'https://www.hud.gov/hud-partners/single-family-handbook-4000-1',
  },
  {
    id: 'hudHandbookPdf',
    label: 'HUD Handbook 4000.1 (August 13, 2025), manual ratio matrix',
    href: 'https://archives.hud.gov/offices/adm/hudclips/handbooks/hsgh/4000-1/HB-4000-1-2025-08-13.pdf',
  },
  {
    id: 'vaDti',
    label: '38 CFR 36.4340, VA underwriting standards, including debt-to-income',
    href: 'https://www.ecfr.gov/current/title-38/section-36.4340',
  },
] as const;

export type DtiBeforeBuyingGuideSourceId =
  (typeof DTI_BEFORE_BUYING_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: DtiBeforeBuyingGuideSourceId): string {
  const source = DTI_BEFORE_BUYING_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

const target = dtiScenario('target');
const carPaidOff = dtiScenario('carPaidOff');
const cardsLowered = dtiScenario('cardsLowered');
const higherPayment = dtiScenario('higherPayment');

export const dtiBeforeBuyingGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'What debt-to-income ratio should I aim for before buying a house?',
    answer:
      `Use two planning lines. Keep the full housing payment at or below ${HOUSING_SHARE_LINE}% of gross monthly income, the rule of thumb in the CFPB home loan toolkit. Keep housing plus your other monthly debts at or below ${TOTAL_DEBT_SHARE_LINE}%, the Fannie Mae manual maximum before the higher band in Selling Guide B3-6-02. In this labeled example, income is ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} a month. The target house payment is ${formatShare(target.frontEnd)} of that income. With a ${formatCurrency(EXAMPLE_CAR_PAYMENT)} car payment, a ${formatCurrency(EXAMPLE_STUDENT_LOAN)} student loan, and ${formatCurrency(EXAMPLE_CARD_MINIMUM)} of card minimums, the total is ${formatShare(target.backEnd)}, over the ${TOTAL_DEBT_SHARE_LINE}% line. Removing the car payment brings the total to ${formatShare(carPaidOff.backEnd)}, inside both lines. These lines are for readiness in this example, not a decision on a loan. Your income, taxes, insurance, and debts will change the result.`,
  },
  {
    question: 'What can I do if my debt-to-income ratio is too high?',
    answer:
      `Lower a monthly debt, or choose a lower house payment, and run the ratios again. In this example, removing the ${formatCurrency(EXAMPLE_CAR_PAYMENT)} car payment moves the total from ${formatShare(target.backEnd)} to ${formatShare(carPaidOff.backEnd)}, inside both planning lines. Cutting the card minimum from ${formatCurrency(EXAMPLE_CARD_MINIMUM)} to ${formatCurrency(EXAMPLE_CARD_MINIMUM_LOWERED)} leaves the total at ${formatShare(cardsLowered.backEnd)}, still over the ${TOTAL_DEBT_SHARE_LINE}% line, so that change is not enough here. A higher principal-and-interest payment of ${formatCurrency(EXAMPLE_HIGHER_MORTGAGE_PAYMENT)} is over both lines, so it is not the payment to use. Paying a debt off uses cash. How that cash changes a down payment is in the down payment guide. How these debts change a price range is in the car and student loan guide. A higher gross income also changes the ratio. Enter your own income in the calculator. This page does not estimate a raise.`,
  },
  {
    question: 'Does lowering a credit card minimum fix a high ratio?',
    answer:
      `Not always. The calculator counts the minimum you enter, not the card balance. In this example, cutting the minimum from ${formatCurrency(EXAMPLE_CARD_MINIMUM)} to ${formatCurrency(EXAMPLE_CARD_MINIMUM_LOWERED)} moves the total from ${formatShare(target.backEnd)} to ${formatShare(cardsLowered.backEnd)}. That is still over the ${TOTAL_DEBT_SHARE_LINE}% planning line, so this page does not treat the lower minimum as enough. Removing the larger car payment does bring the example inside both lines. A smaller change can still leave the payment over the line you are using.`,
  },
  {
    question: 'What is the difference between front-end and back-end DTI?',
    answer:
      `Front-end is the housing payment divided by gross monthly income. Back-end adds the other monthly debts first, then divides by the same income. The glossary at /learn/dti defines both. In this example the target housing payment is ${formatCurrency(target.housingCosts)} a month, which is ${formatShare(target.frontEnd)} of ${formatCurrency(EXAMPLE_MONTHLY_INCOME)}. The other debts are ${formatCurrency(target.nonHousingDebts)}, and the total share is ${formatShare(target.backEnd)}. Gross income is pay before taxes. The CFPB defines the ratio as all monthly debt payments divided by gross monthly income, and says different products use different limits.`,
  },
  {
    question: 'If my ratio is under a published program figure, does the payment fit?',
    answer:
      `No. Fannie Mae's manual maximum is ${TOTAL_DEBT_SHARE_LINE}% of stable monthly income, with room up to ${FANNIE_MANUAL_HIGHER_BAND}% when the credit score and reserve requirements in the Eligibility Matrix are met, and Desktop Underwriter allows up to ${FANNIE_DU_MAXIMUM}%. HUD's manual matrix lists ${FHA_MANUAL_HOUSING}% housing and ${FHA_MANUAL_TOTAL}% total when no compensating factors are required, and higher bands when the factors it names are documented. The VA regulation states a standard of ${VA_DTI_STANDARD}% or less and weighs residual income with it. A share under one of those figures is not the same as the payment fitting your budget. In this example the higher house payment is ${formatShare(higherPayment.frontEnd)} housing and ${formatShare(higherPayment.backEnd)} total. It sits under several of those figures and still over both planning lines, so this page does not treat it as the payment to use.`,
  },
  {
    question: 'Does this example use a mortgage rate?',
    answer:
      `No. The DTI calculator takes the monthly principal-and-interest payment you enter. It does not take a rate. This example uses ${formatCurrency(EXAMPLE_MORTGAGE_PAYMENT)} of principal and interest, ${formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)} a year of property tax, and ${formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year of insurance. It does not estimate a rate or a loan offer.`,
  },
];
