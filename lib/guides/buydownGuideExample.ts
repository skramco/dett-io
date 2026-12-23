import { calcHref } from '@/lib/guides/calcHref';
import { calculateDTI, type DTIInputs } from '@/lib/calculators/dti';
import { calculateLoanTimeline, type TimelineScenario } from '@/lib/calculators/loanTimeline';
import { monthlyPayment } from '@/lib/calculators/mortgageMath';
import type { LoanTimelineInputs } from '@/lib/calculators/types';
import { formatCurrency } from '@/lib/format';

/** Page slug. Also the Clozable utm_content value. */
export const BUYDOWN_GUIDE_SLUG = 'is-a-2-1-buydown-worth-it';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const BUYDOWN_GUIDE_REVIEWED_ISO = '2026-12-22';
export const BUYDOWN_GUIDE_REVIEWED_LABEL = 'December 22, 2026';

export const BUYDOWN_GUIDE_TITLE =
  'Is a 2-1 Buydown Worth It? What the Payment Does After Year Two';

export const BUYDOWN_GUIDE_DESCRIPTION =
  'One labeled household offered a 2-1 buydown on a $320,000 loan at a 6.75% example note rate sees how the payment starts lower, steps up each year, and returns to the full note payment, what the buydown costs, and whether the full payment fits example income and monthly debts.';

/**
 * Total-debt planning line used on the recent guides. A share at or under this
 * line is the budget check for this example. It is not a decision on a loan.
 */
export const TOTAL_DEBT_SHARE_LINE = 36;

/** Labeled example household. Every rate below is an example. */
export const EXAMPLE_HOME_PRICE = 400_000;
export const EXAMPLE_DOWN_PERCENT = 20;
export const EXAMPLE_DOWN_PAYMENT = (EXAMPLE_HOME_PRICE * EXAMPLE_DOWN_PERCENT) / 100;
export const EXAMPLE_LOAN_AMOUNT = EXAMPLE_HOME_PRICE - EXAMPLE_DOWN_PAYMENT;
export const EXAMPLE_LOAN_TERM = 30;
export const EXAMPLE_TERM_MONTHS = EXAMPLE_LOAN_TERM * 12;
export const EXAMPLE_NOTE_RATE = 6.75;
export const EXAMPLE_YEAR1_RATE = EXAMPLE_NOTE_RATE - 2;
export const EXAMPLE_YEAR2_RATE = EXAMPLE_NOTE_RATE - 1;
export const EXAMPLE_POINTS_RATE = 6.25;
export const EXAMPLE_POINTS_COST = 6_400;
export const EXAMPLE_POINTS_COUNT = 2;
export const EXAMPLE_FIFTEEN_YEAR_RATE = 6;
export const EXAMPLE_ARM_INITIAL_RATE = 6.25;
export const EXAMPLE_ARM_FIXED_PERIOD = 5;
export const EXAMPLE_ARM_ADJUSTMENT_FREQUENCY = 6;
export const EXAMPLE_ARM_INITIAL_CAP = 2;
export const EXAMPLE_ARM_MARGIN = 2.75;
export const EXAMPLE_ARM_ADJUSTMENT_CAP = 1;
export const EXAMPLE_ARM_LIFETIME_CAP = 5;
export const EXAMPLE_INDEX_RATE = 4;
export const EXAMPLE_PROPERTY_TAX_ANNUAL = 4_800;
export const EXAMPLE_INSURANCE_ANNUAL = 1_800;
export const EXAMPLE_MONTHLY_TAX = EXAMPLE_PROPERTY_TAX_ANNUAL / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_MONTHLY_HOUSING_EXTRAS = EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE;
export const EXAMPLE_MONTHLY_INCOME = 8_500;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_CAR_PAYMENT = 420;
export const EXAMPLE_STUDENT_LOAN = 180;
export const EXAMPLE_OTHER_DEBTS = EXAMPLE_CAR_PAYMENT + EXAMPLE_STUDENT_LOAN;
export const EXAMPLE_STAY_YEARS = 7;
export const EXAMPLE_SHORT_STAY_YEARS = 5;
export const EXAMPLE_CREDIT_SCORE = 740;
export const EXAMPLE_HOA = 0;

export const EXAMPLE_INPUTS: LoanTimelineInputs = {
  loanAmount: EXAMPLE_LOAN_AMOUNT,
  loanTerm: EXAMPLE_LOAN_TERM,
  expectedYearsInHome: EXAMPLE_STAY_YEARS,
  parRate: EXAMPLE_NOTE_RATE,
  pointsRate: EXAMPLE_POINTS_RATE,
  pointsCost: EXAMPLE_POINTS_COST,
  lenderCredit: 0,
  lenderCreditRate: EXAMPLE_NOTE_RATE,
  buydownType: '2-1',
  armInitialRate: EXAMPLE_ARM_INITIAL_RATE,
  armFixedPeriod: EXAMPLE_ARM_FIXED_PERIOD,
  armAdjustmentFrequency: EXAMPLE_ARM_ADJUSTMENT_FREQUENCY,
  armInitialCap: EXAMPLE_ARM_INITIAL_CAP,
  armMargin: EXAMPLE_ARM_MARGIN,
  armAdjustmentCap: EXAMPLE_ARM_ADJUSTMENT_CAP,
  armLifetimeCap: EXAMPLE_ARM_LIFETIME_CAP,
  expectedIndexRate: EXAMPLE_INDEX_RATE,
  fifteenYearRate: EXAMPLE_FIFTEEN_YEAR_RATE,
  monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
  otherMonthlyDebts: EXAMPLE_OTHER_DEBTS,
  targetMonthlySavings: 0,
  homePrice: EXAMPLE_HOME_PRICE,
  propertyTaxAnnual: EXAMPLE_PROPERTY_TAX_ANNUAL,
  homeInsuranceAnnual: EXAMPLE_INSURANCE_ANNUAL,
  hoaFees: EXAMPLE_HOA,
  creditScore: EXAMPLE_CREDIT_SCORE,
};

/** Keys useUrlInputs reads, in the loan-timeline page's state order. */
export const EXAMPLE_INPUT_KEYS = Object.keys(EXAMPLE_INPUTS);

function inputsForStay(years: number): LoanTimelineInputs {
  return { ...EXAMPLE_INPUTS, expectedYearsInHome: years };
}

export const EXAMPLE_TIMELINE_HREF = calcHref('loan-timeline', { ...EXAMPLE_INPUTS });
export const EXAMPLE_FIVE_YEAR_HREF = calcHref('loan-timeline', {
  ...inputsForStay(EXAMPLE_SHORT_STAY_YEARS),
});

const sevenYearResult = calculateLoanTimeline(inputsForStay(EXAMPLE_STAY_YEARS));
const fiveYearResult = calculateLoanTimeline(inputsForStay(EXAMPLE_SHORT_STAY_YEARS));

function scenarioNamed(result: ReturnType<typeof calculateLoanTimeline>, option: string): TimelineScenario {
  const scenario = result.scenarios.find((item) => item.option === option);
  if (!scenario) throw new Error(`Missing loan-timeline option ${option}`);
  return scenario;
}

export const SEVEN_YEAR_PAR = scenarioNamed(sevenYearResult, `${EXAMPLE_LOAN_TERM}-Year Fixed (Par)`);
export const SEVEN_YEAR_POINTS = scenarioNamed(sevenYearResult, `${EXAMPLE_LOAN_TERM}-Year Fixed (Points)`);
export const SEVEN_YEAR_BUYDOWN = scenarioNamed(sevenYearResult, '2-1 Buydown');
export const FIVE_YEAR_PAR = scenarioNamed(fiveYearResult, `${EXAMPLE_LOAN_TERM}-Year Fixed (Par)`);
export const FIVE_YEAR_POINTS = scenarioNamed(fiveYearResult, `${EXAMPLE_LOAN_TERM}-Year Fixed (Points)`);
export const FIVE_YEAR_BUYDOWN = scenarioNamed(fiveYearResult, '2-1 Buydown');

export const YEAR1_PI = monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_YEAR1_RATE, EXAMPLE_TERM_MONTHS);
export const YEAR2_PI = monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_YEAR2_RATE, EXAMPLE_TERM_MONTHS);
export const YEAR3_PI = monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_NOTE_RATE, EXAMPLE_TERM_MONTHS);
export const POINTS_PI = monthlyPayment(EXAMPLE_LOAN_AMOUNT, EXAMPLE_POINTS_RATE, EXAMPLE_TERM_MONTHS);

export const YEAR1_PI_ROUNDED = Math.round(YEAR1_PI);
export const YEAR2_PI_ROUNDED = Math.round(YEAR2_PI);
export const YEAR3_PI_ROUNDED = Math.round(YEAR3_PI);
export const POINTS_PI_ROUNDED = Math.round(POINTS_PI);

export const YEAR2_PI_STEP = YEAR2_PI - YEAR1_PI;
export const YEAR3_PI_STEP = YEAR3_PI - YEAR2_PI;
export const YEAR2_PI_STEP_ROUNDED = Math.round(YEAR2_PI_STEP);
export const YEAR3_PI_STEP_ROUNDED = Math.round(YEAR3_PI_STEP);

export const BUYDOWN_COST = Math.round((YEAR3_PI - YEAR1_PI) * 12 + (YEAR3_PI - YEAR2_PI) * 12);
export const CALCULATOR_BUYDOWN_COST = sevenYearResult.details.buydownCost as number;

export const CALCULATOR_YEAR1_HOUSING = SEVEN_YEAR_BUYDOWN.housingPayment;
export const CALCULATOR_YEAR1_BACK_END = SEVEN_YEAR_BUYDOWN.backEndDti;
export const CALCULATOR_YEAR1_FRONT_END = SEVEN_YEAR_BUYDOWN.frontEndDti;
export const CALCULATOR_YEAR1_BAND = SEVEN_YEAR_BUYDOWN.affordabilityBand;
export const CALCULATOR_MAX_PAYMENT_DURING_HOLD = SEVEN_YEAR_BUYDOWN.maxPaymentDuringHold;
export const CALCULATOR_SUMMARY = sevenYearResult.summary;

function dtiInputs(mortgagePayment: number): DTIInputs {
  return {
    monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
    mortgagePayment,
    propertyTax: EXAMPLE_PROPERTY_TAX_ANNUAL,
    homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
    hoaFees: EXAMPLE_HOA,
    carPayments: EXAMPLE_CAR_PAYMENT,
    studentLoans: EXAMPLE_STUDENT_LOAN,
    creditCardMinimums: 0,
    personalLoans: 0,
    childSupport: 0,
    otherDebts: 0,
  };
}

export const DTI_YEAR1_INPUTS = dtiInputs(YEAR1_PI_ROUNDED);
export const DTI_YEAR2_INPUTS = dtiInputs(YEAR2_PI_ROUNDED);
export const DTI_YEAR3_INPUTS = dtiInputs(YEAR3_PI_ROUNDED);
export const DTI_POINTS_INPUTS = dtiInputs(POINTS_PI_ROUNDED);

export const DTI_YEAR1_HREF = calcHref('dti', { ...DTI_YEAR1_INPUTS });
export const DTI_YEAR2_HREF = calcHref('dti', { ...DTI_YEAR2_INPUTS });
export const DTI_YEAR3_HREF = calcHref('dti', { ...DTI_YEAR3_INPUTS });

export const DTI_YEAR1_RESULT = calculateDTI(DTI_YEAR1_INPUTS);
export const DTI_YEAR2_RESULT = calculateDTI(DTI_YEAR2_INPUTS);
export const DTI_YEAR3_RESULT = calculateDTI(DTI_YEAR3_INPUTS);
export const DTI_POINTS_RESULT = calculateDTI(DTI_POINTS_INPUTS);

export interface PaymentYearRow {
  id: 'year1' | 'year2' | 'year3';
  period: string;
  effectiveRate: number;
  principalAndInterest: number;
  principalAndInterestRounded: number;
  housing: number;
  otherDebts: number;
  totalDebts: number;
  frontEnd: number;
  backEnd: number;
  fitsTotalDebtLine: boolean;
}

function paymentYearRow(
  id: PaymentYearRow['id'],
  period: string,
  effectiveRate: number,
  principalAndInterest: number,
  dti: ReturnType<typeof calculateDTI>
): PaymentYearRow {
  const backEnd = dti.details.backEndDTI as number;
  return {
    id,
    period,
    effectiveRate,
    principalAndInterest,
    principalAndInterestRounded: Math.round(principalAndInterest),
    housing: dti.details.housingCosts as number,
    otherDebts: EXAMPLE_OTHER_DEBTS,
    totalDebts: dti.details.totalMonthlyDebts as number,
    frontEnd: dti.details.frontEndDTI as number,
    backEnd,
    fitsTotalDebtLine: backEnd <= TOTAL_DEBT_SHARE_LINE,
  };
}

export const YEAR1_ROW = paymentYearRow(
  'year1',
  'Year 1',
  EXAMPLE_YEAR1_RATE,
  YEAR1_PI,
  DTI_YEAR1_RESULT
);
export const YEAR2_ROW = paymentYearRow(
  'year2',
  'Year 2',
  EXAMPLE_YEAR2_RATE,
  YEAR2_PI,
  DTI_YEAR2_RESULT
);
export const YEAR3_ROW = paymentYearRow(
  'year3',
  'Year 3 onward',
  EXAMPLE_NOTE_RATE,
  YEAR3_PI,
  DTI_YEAR3_RESULT
);
export const PAYMENT_YEAR_ROWS = [YEAR1_ROW, YEAR2_ROW, YEAR3_ROW] as const;

export const POINTS_HOUSING = DTI_POINTS_RESULT.details.housingCosts as number;
export const POINTS_FRONT_END = DTI_POINTS_RESULT.details.frontEndDTI as number;
export const POINTS_BACK_END = DTI_POINTS_RESULT.details.backEndDTI as number;
export const POINTS_TOTAL_DEBTS = DTI_POINTS_RESULT.details.totalMonthlyDebts as number;
export const POINTS_FITS_TOTAL_DEBT_LINE = POINTS_BACK_END <= TOTAL_DEBT_SHARE_LINE;

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatExampleRate(value: number): string {
  return `${Number(value.toFixed(3))}%`;
}

export function formatPi(value: number): string {
  return formatCurrency(value, 2);
}

export const BUYDOWN_GUIDE_SOURCES = [
  {
    id: 'fannieBuydown',
    label: 'Fannie Mae Selling Guide B2-1.4-04, Temporary Interest Rate Buydowns',
    href: 'https://selling-guide.fanniemae.com/sel/b2-1.4-04/temporary-interest-rate-buydowns',
  },
  {
    id: 'fannieIpc',
    label: 'Fannie Mae Selling Guide B3-4.1-02, Interested Party Contributions (IPCs)',
    href: 'https://selling-guide.fanniemae.com/Selling-Guide/Origination-through-Closing/Subpart-B3-Underwriting-Borrowers/Chapter-B3-4-Asset-Assessment/Section-B3-4-1-General-Asset-Requirements/1032996781/B3-4-1-02-Interested-Party-Contributions-IPCs-09-06-2023.htm',
  },
  {
    id: 'cfpbPoints',
    label: 'Consumer Financial Protection Bureau, how to use lender credits and discount points',
    href: 'https://www.consumerfinance.gov/ask-cfpb/how-should-i-use-lender-credits-and-points-also-called-discount-points-en-136/',
  },
  {
    id: 'cfpbDti',
    label: 'Consumer Financial Protection Bureau, what is a debt-to-income ratio?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-en-1791/',
  },
] as const;

export type BuydownGuideSourceId = (typeof BUYDOWN_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: BuydownGuideSourceId): string {
  const source = BUYDOWN_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

export const buydownGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'Is a 2-1 buydown worth it for this example household?',
    answer: `On this labeled example, the 2-1 buydown lowers principal and interest for two years, then the full note payment starts. Year 1 principal and interest is ${formatCurrency(YEAR1_PI_ROUNDED)}, year 2 is ${formatCurrency(YEAR2_PI_ROUNDED)}, and year 3 onward is ${formatCurrency(YEAR3_PI_ROUNDED)}. Over a ${EXAMPLE_STAY_YEARS}-year stay the buydown net cost is ${formatCurrency(SEVEN_YEAR_BUYDOWN.netCost)}, the same as the plain 30-year loan. From year 3 the housing payment is ${formatCurrency(YEAR3_ROW.housing)}, and total monthly debts are ${formatShare(YEAR3_ROW.backEnd)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income, above the ${TOTAL_DEBT_SHARE_LINE}% planning line. The full payment does not fit this example budget. A household with different income or debts can get a different result. These figures are a readiness check for this example, not a decision on a loan.`,
  },
  {
    question: 'Does the payment stay lower after year two?',
    answer: `No. A 2-1 buydown does not change the note rate or the loan balance schedule. Funds set aside at closing cover part of the payment in year 1, when the effective rate is ${formatExampleRate(EXAMPLE_YEAR1_RATE)}, and in year 2, when the effective rate is ${formatExampleRate(EXAMPLE_YEAR2_RATE)}. From year 3 the borrower pays the full note payment at the ${formatExampleRate(EXAMPLE_NOTE_RATE)} example note rate. In this example that is ${formatCurrency(YEAR3_PI_ROUNDED)} of principal and interest, and ${formatCurrency(YEAR3_ROW.housing)} with tax and insurance.`,
  },
  {
    question: 'Does a 2-1 buydown lower the total cost over a five-year or seven-year stay?',
    answer: `Not on this example, when the buydown cost is counted. The buydown cost is ${formatCurrency(BUYDOWN_COST)}, equal to the payment reductions in the first two years. Over ${EXAMPLE_STAY_YEARS} years the 2-1 buydown net cost is ${formatCurrency(SEVEN_YEAR_BUYDOWN.netCost)} and the plain 30-year net cost is ${formatCurrency(SEVEN_YEAR_PAR.netCost)}. Over ${EXAMPLE_SHORT_STAY_YEARS} years both are ${formatCurrency(FIVE_YEAR_BUYDOWN.netCost)}. The buydown shifts when the payments are lower. It does not lower the total. If the seller or builder pays the buydown, the buyer pays less in the first two years without paying the ${formatCurrency(BUYDOWN_COST)}, and the full note payment still starts in year 3.`,
  },
  {
    question: 'Why does the timeline calculator show a Year 1 payment for the 2-1 buydown?',
    answer: `The Which Loan Fits My Timeline? calculator bases the 2-1 buydown debt-to-income figures and labels on the Year 1 payment only. For this example it shows a ${formatCurrency(CALCULATOR_YEAR1_HOUSING)} housing payment and a ${formatShare(CALCULATOR_YEAR1_BACK_END)} back-end share, and it uses ${formatCurrency(CALCULATOR_MAX_PAYMENT_DURING_HOLD)} as the highest principal and interest during the stay. The payment still steps up to ${formatCurrency(YEAR2_ROW.housing)} of housing in year 2 and ${formatCurrency(YEAR3_ROW.housing)} from year 3, which is ${formatShare(YEAR3_ROW.backEnd)} of income with the other debts. This page checks that full Year 3 payment against the ${TOTAL_DEBT_SHARE_LINE}% planning line.`,
  },
  {
    question: 'Does the points option fit this example budget?',
    answer: `No. Paying ${formatCurrency(EXAMPLE_POINTS_COST)} for a ${formatExampleRate(EXAMPLE_POINTS_RATE)} example rate lowers net cost over these stays in this example: ${formatCurrency(SEVEN_YEAR_POINTS.netCost)} over ${EXAMPLE_STAY_YEARS} years, against ${formatCurrency(SEVEN_YEAR_PAR.netCost)} on the plain 30-year loan. The housing payment is ${formatCurrency(POINTS_HOUSING)}, and total monthly debts are ${formatShare(POINTS_BACK_END)} of income, above the ${TOTAL_DEBT_SHARE_LINE}% planning line. A lower net cost does not make that payment fit this example budget. This page does not treat points as the option to use for this household.`,
  },
  {
    question: 'Are the rates in this example rates I will be offered?',
    answer: `No. The ${formatExampleRate(EXAMPLE_NOTE_RATE)} note rate, the ${formatExampleRate(EXAMPLE_YEAR1_RATE)} and ${formatExampleRate(EXAMPLE_YEAR2_RATE)} bought-down effective rates, the ${formatExampleRate(EXAMPLE_POINTS_RATE)} points rate, and the other rates on the calculator link are examples chosen for this illustration. None is a current market rate, an offer, or a promise. Replace every rate with the figures on the written estimate you were given.`,
  },
  {
    question: 'What happens to unused buydown funds if the loan is paid off early?',
    answer:
      'Fannie Mae says that if the mortgage is paid in full during the buydown period, the funds should be credited to the total amount required to pay off the mortgage, or they may be returned to either the borrower or the lender as specified in the buydown agreement. Ask what the written buydown agreement says before accepting the offer. This page does not go beyond that Fannie Mae description.',
  },
];
