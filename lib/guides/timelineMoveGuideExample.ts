import { calcHref } from '@/lib/guides/calcHref';
import {
  calculateLoanTimeline,
  getArmProductName,
  getWorstCaseRatePath,
  type TimelineScenario,
} from '@/lib/calculators/loanTimeline';
import {
  BACK_END_DTI_COMFORTABLE_PERCENT,
  BACK_END_DTI_STRETCH_PERCENT,
  FRONT_END_DTI_COMFORTABLE_PERCENT,
} from '@/lib/calculators/mortgageMath';
import type { LoanTimelineInputs } from '@/lib/calculators/types';
import { formatCurrency } from '@/lib/format';
import { DEFAULT_RATES, RATES_AS_OF_LABEL } from '@/lib/rates/defaultRates';

/** Page slug. Also the Clozable utm_content value. */
export const TIMELINE_GUIDE_SLUG = 'mortgage-if-moving-in-five-to-seven-years';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const TIMELINE_GUIDE_REVIEWED_ISO = '2026-12-08';
export const TIMELINE_GUIDE_REVIEWED_LABEL = 'December 8, 2026';

export const TIMELINE_GUIDE_TITLE =
  'If I Plan to Move in Five to Seven Years, How Do a 30-Year Fixed, a 15-Year Fixed, an ARM, and Points Compare?';

export const TIMELINE_GUIDE_DESCRIPTION =
  'One labeled household compares a 30-year fixed, the same loan with discount points, a 5/6 ARM, and a 15-year fixed over a seven-year stay, including upfront points and the balance left at sale, then checks each payment against income and other monthly debts.';

/**
 * Planning lines used on the recent guides. Housing matches the calculator's
 * comfortable front-end line. The total-debt line is the Fannie Mae manual
 * maximum before the higher band, which is tighter than the calculator's
 * 43% comfortable back-end line.
 */
export const HOUSING_SHARE_LINE = FRONT_END_DTI_COMFORTABLE_PERCENT;
export const TOTAL_DEBT_SHARE_LINE = 36;
export const FANNIE_MANUAL_HIGHER_BAND = 45;
export const FANNIE_DU_MAXIMUM = 50;
export const CALCULATOR_COMFORTABLE_BACK_END = BACK_END_DTI_COMFORTABLE_PERCENT;
export const CALCULATOR_STRETCH_BACK_END = BACK_END_DTI_STRETCH_PERCENT;

/**
 * Labeled example household. Rates, caps, and the loan amount match the
 * loan-timeline calculator defaults and are passed on the link so a live
 * rate update cannot replace them. Income and debts are not the calculator
 * defaults (those are zero, and the calculator will not recommend an option
 * without income). Lender credit is set to zero so the calculator's default
 * credit does not appear as a fifth option.
 */
export const EXAMPLE_LOAN_AMOUNT = 360_000;
export const EXAMPLE_HOME_PRICE = 450_000;
export const EXAMPLE_DOWN_PAYMENT = EXAMPLE_HOME_PRICE - EXAMPLE_LOAN_AMOUNT;
export const EXAMPLE_DOWN_PERCENT = 20;
export const EXAMPLE_TAX_RATE = 1.2;
export const EXAMPLE_PROPERTY_TAX_ANNUAL = (EXAMPLE_HOME_PRICE * EXAMPLE_TAX_RATE) / 100;
export const EXAMPLE_INSURANCE_ANNUAL = 1_800;
export const EXAMPLE_MONTHLY_TAX = EXAMPLE_PROPERTY_TAX_ANNUAL / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_MONTHLY_HOUSING_EXTRAS = EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE;
export const EXAMPLE_MONTHLY_INCOME = 11_000;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_CAR_PAYMENT = 480;
export const EXAMPLE_OTHER_MINIMUMS = 170;
export const EXAMPLE_OTHER_DEBTS = EXAMPLE_CAR_PAYMENT + EXAMPLE_OTHER_MINIMUMS;
export const EXAMPLE_STAY_YEARS = 7;
export const EXAMPLE_SHORT_STAY_YEARS = 5;
export const EXAMPLE_LOAN_TERM = 30;
export const EXAMPLE_PAR_RATE = DEFAULT_RATES.thirtyYearFixed;
export const EXAMPLE_POINTS_RATE_DROP = 0.5;
export const EXAMPLE_POINTS_RATE = EXAMPLE_PAR_RATE - EXAMPLE_POINTS_RATE_DROP;
export const EXAMPLE_POINTS_COST = 7_200;
export const EXAMPLE_FIFTEEN_YEAR_RATE = DEFAULT_RATES.fifteenYearFixed;
export const EXAMPLE_ARM_INITIAL_RATE = DEFAULT_RATES.fiveOneArm;
export const EXAMPLE_ARM_FIXED_PERIOD = 5;
export const EXAMPLE_ARM_ADJUSTMENT_FREQUENCY = 6;
export const EXAMPLE_ARM_INITIAL_CAP = 2;
export const EXAMPLE_ARM_MARGIN = 2.75;
export const EXAMPLE_ARM_ADJUSTMENT_CAP = 1;
export const EXAMPLE_ARM_LIFETIME_CAP = 5;
export const EXAMPLE_INDEX_RATE = 4;
export const EXAMPLE_CREDIT_SCORE = 740;
export const EXAMPLE_RATE_AS_OF_LABEL = RATES_AS_OF_LABEL;

export const EXAMPLE_ARM_PRODUCT = getArmProductName(
  EXAMPLE_ARM_FIXED_PERIOD,
  EXAMPLE_ARM_ADJUSTMENT_FREQUENCY
);

export const EXAMPLE_INPUTS: LoanTimelineInputs = {
  loanAmount: EXAMPLE_LOAN_AMOUNT,
  loanTerm: EXAMPLE_LOAN_TERM,
  expectedYearsInHome: EXAMPLE_STAY_YEARS,
  parRate: EXAMPLE_PAR_RATE,
  pointsRate: EXAMPLE_POINTS_RATE,
  pointsCost: EXAMPLE_POINTS_COST,
  lenderCredit: 0,
  lenderCreditRate: EXAMPLE_PAR_RATE,
  buydownType: 'none',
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
  hoaFees: 0,
  creditScore: EXAMPLE_CREDIT_SCORE,
};

/** Keys useUrlInputs reads, in the loan-timeline page's state order. */
export const EXAMPLE_INPUT_KEYS = Object.keys(EXAMPLE_INPUTS);

export type TimelineOptionId = 'par' | 'points' | 'arm' | 'fifteen';

export interface TimelineOptionRow {
  id: TimelineOptionId;
  option: string;
  rate: number;
  /** True only for the 30-year and 15-year PMMS series. The points gap and the ARM rate are not. */
  rateIsPmms: boolean;
  termYears: number;
  upfrontCost: number;
  initialPayment: number;
  maxPaymentDuringHold: number;
  totalPaidDuringHold: number;
  remainingBalance: number;
  principalPaid: number;
  netCost: number;
  housingPayment: number;
  frontEndDti: number;
  backEndDti: number;
  fitsHousingLine: boolean;
  fitsTotalDebtLine: boolean;
  /** True only when both planning lines are met. A false row is not the option to use. */
  fitsBudget: boolean;
  affordabilityBand: TimelineScenario['affordabilityBand'];
}

export interface PaymentBudget {
  principalAndInterest: number;
  housing: number;
  frontEnd: number;
  backEnd: number;
  fitsHousingLine: boolean;
  fitsTotalDebtLine: boolean;
  fitsBudget: boolean;
}

export interface ArmYearRow {
  year: number;
  expectedRate: number;
  expectedPayment: number;
  capRate: number;
  capPayment: number;
  risingRate: number;
  risingPayment: number;
  fallingRate: number;
  fallingPayment: number;
  expectedBudget: PaymentBudget;
  capBudget: PaymentBudget;
}

function roundShare(amount: number, income: number): number {
  return Math.round((amount / income) * 1000) / 10;
}

export function budgetForPrincipalAndInterest(principalAndInterest: number): PaymentBudget {
  const housing = Math.round(principalAndInterest + EXAMPLE_MONTHLY_HOUSING_EXTRAS);
  const frontEnd = roundShare(housing, EXAMPLE_MONTHLY_INCOME);
  const backEnd = roundShare(housing + EXAMPLE_OTHER_DEBTS, EXAMPLE_MONTHLY_INCOME);
  const fitsHousingLine = frontEnd <= HOUSING_SHARE_LINE;
  const fitsTotalDebtLine = backEnd <= TOTAL_DEBT_SHARE_LINE;
  return {
    principalAndInterest,
    housing,
    frontEnd,
    backEnd,
    fitsHousingLine,
    fitsTotalDebtLine,
    fitsBudget: fitsHousingLine && fitsTotalDebtLine,
  };
}

function rowFromScenario(id: TimelineOptionId, scenario: TimelineScenario, rateIsPmms: boolean): TimelineOptionRow {
  const fitsHousingLine = scenario.frontEndDti <= HOUSING_SHARE_LINE;
  const fitsTotalDebtLine = scenario.backEndDti <= TOTAL_DEBT_SHARE_LINE;
  return {
    id,
    option: scenario.option,
    rate: scenario.rate,
    rateIsPmms,
    termYears: scenario.termYears,
    upfrontCost: scenario.upfrontCost,
    initialPayment: scenario.initialPayment,
    maxPaymentDuringHold: scenario.maxPaymentDuringHold,
    totalPaidDuringHold: scenario.totalPaidDuringHold,
    remainingBalance: scenario.remainingBalance,
    principalPaid: scenario.principalPaid,
    netCost: scenario.netCost,
    housingPayment: scenario.housingPayment,
    frontEndDti: scenario.frontEndDti,
    backEndDti: scenario.backEndDti,
    fitsHousingLine,
    fitsTotalDebtLine,
    fitsBudget: fitsHousingLine && fitsTotalDebtLine,
    affordabilityBand: scenario.affordabilityBand,
  };
}

const OPTION_NAMES: Record<TimelineOptionId, { name: string; rateIsPmms: boolean }> = {
  par: { name: `${EXAMPLE_LOAN_TERM}-Year Fixed (Par)`, rateIsPmms: true },
  points: { name: `${EXAMPLE_LOAN_TERM}-Year Fixed (Points)`, rateIsPmms: false },
  arm: { name: EXAMPLE_ARM_PRODUCT, rateIsPmms: false },
  fifteen: { name: '15-Year Fixed', rateIsPmms: true },
};

function rowsFor(inputs: LoanTimelineInputs): TimelineOptionRow[] {
  const result = calculateLoanTimeline(inputs);
  return (Object.keys(OPTION_NAMES) as TimelineOptionId[]).map((id) => {
    const spec = OPTION_NAMES[id];
    const scenario = result.scenarios.find((item) => item.option === spec.name);
    if (!scenario) throw new Error(`Missing loan-timeline option ${spec.name}`);
    return rowFromScenario(id, scenario, spec.rateIsPmms);
  });
}

function inputsForStay(years: number): LoanTimelineInputs {
  return { ...EXAMPLE_INPUTS, expectedYearsInHome: years };
}

const sevenYearResult = calculateLoanTimeline(inputsForStay(EXAMPLE_STAY_YEARS));
const fiveYearResult = calculateLoanTimeline(inputsForStay(EXAMPLE_SHORT_STAY_YEARS));

export const SEVEN_YEAR_OPTIONS = rowsFor(inputsForStay(EXAMPLE_STAY_YEARS));
export const FIVE_YEAR_OPTIONS = rowsFor(inputsForStay(EXAMPLE_SHORT_STAY_YEARS));

export function timelineOption(options: TimelineOptionRow[], id: TimelineOptionId): TimelineOptionRow {
  const row = options.find((item) => item.id === id);
  if (!row) throw new Error(`Missing timeline option ${id}`);
  return row;
}

export const SEVEN_YEAR_PAR = timelineOption(SEVEN_YEAR_OPTIONS, 'par');
export const SEVEN_YEAR_POINTS = timelineOption(SEVEN_YEAR_OPTIONS, 'points');
export const SEVEN_YEAR_ARM = timelineOption(SEVEN_YEAR_OPTIONS, 'arm');
export const SEVEN_YEAR_FIFTEEN = timelineOption(SEVEN_YEAR_OPTIONS, 'fifteen');
export const FIVE_YEAR_PAR = timelineOption(FIVE_YEAR_OPTIONS, 'par');
export const FIVE_YEAR_POINTS = timelineOption(FIVE_YEAR_OPTIONS, 'points');
export const FIVE_YEAR_ARM = timelineOption(FIVE_YEAR_OPTIONS, 'arm');
export const FIVE_YEAR_FIFTEEN = timelineOption(FIVE_YEAR_OPTIONS, 'fifteen');

export const SEVEN_YEAR_LOWEST_NET_COST = SEVEN_YEAR_OPTIONS.reduce((lowest, row) =>
  row.netCost < lowest.netCost ? row : lowest
);
export const FIVE_YEAR_LOWEST_NET_COST = FIVE_YEAR_OPTIONS.reduce((lowest, row) =>
  row.netCost < lowest.netCost ? row : lowest
);

export const POINTS_MONTHLY_SAVINGS = sevenYearResult.details.pointsMonthlySavings as number;
export const POINTS_BREAK_EVEN_MONTHS = sevenYearResult.details.pointsBreakEvenMonths as number;
export const FULLY_INDEXED_RATE = sevenYearResult.details.fullyIndexedRate as number;
export const ARM_ADJUSTED_RATE = sevenYearResult.details.armAdjustedRate as number;
export const ARM_ADJUSTED_PAYMENT = sevenYearResult.details.armAdjustedPayment as number;
export const ARM_WORST_CASE_RATE = sevenYearResult.details.worstCaseRate as number;
export const ARM_WORST_CASE_PAYMENT = sevenYearResult.details.worstCasePayment as number;
export const ARM_WORST_CASE_YEAR = sevenYearResult.details.worstCaseYear as number;
export const FALLING_INDEX = sevenYearResult.details.fallingIndex as number;
export const RISING_INDEX = sevenYearResult.details.risingIndex as number;
export const ARM_P10_TOTAL_PAID = sevenYearResult.details.p10TotalPaid as number;
export const ARM_P90_TOTAL_PAID = sevenYearResult.details.p90TotalPaid as number;
export const ARM_MODEL_SAMPLE_COUNT = sevenYearResult.details.mcSamples as number;
export const ARM_SHARE_OF_PATHS_BELOW_PAR = sevenYearResult.details.pctArmCheaper as number;
export const ARM_HAS_ADJUSTED_BY_YEAR_SEVEN = sevenYearResult.details.armAdjusts === 1;
export const ARM_HAS_ADJUSTED_BY_YEAR_FIVE = fiveYearResult.details.armAdjusts === 1;

export const EXPECTED_ADJUSTED_BUDGET = budgetForPrincipalAndInterest(ARM_ADJUSTED_PAYMENT);
export const WORST_CASE_BUDGET = budgetForPrincipalAndInterest(ARM_WORST_CASE_PAYMENT);

export const EXTRA_PRINCIPAL_MONTHLY = sevenYearResult.fifteenYearAlternative?.extraMonthly ?? null;
export const EXTRA_PRINCIPAL_PI = sevenYearResult.fifteenYearAlternative?.totalPiPayment ?? null;
export const EXTRA_PRINCIPAL_BUDGET =
  EXTRA_PRINCIPAL_PI == null ? null : budgetForPrincipalAndInterest(EXTRA_PRINCIPAL_PI);

const armYears = [EXAMPLE_ARM_FIXED_PERIOD, EXAMPLE_ARM_FIXED_PERIOD + 1, EXAMPLE_STAY_YEARS];

export const ARM_YEAR_ROWS: ArmYearRow[] = armYears.map((year) => {
  const row = sevenYearResult.armSchedule.find((item) => item.year === year);
  if (!row) throw new Error(`ARM schedule is missing year ${year}`);
  return {
    year,
    expectedRate: row.armRate,
    expectedPayment: row.armPayment,
    capRate: row.worstRate,
    capPayment: row.worstPayment,
    risingRate: row.risingRate,
    risingPayment: row.risingPayment,
    fallingRate: row.fallingRate,
    fallingPayment: row.fallingPayment,
    expectedBudget: budgetForPrincipalAndInterest(row.armPayment),
    capBudget: budgetForPrincipalAndInterest(row.worstPayment),
  };
});

function armYear(year: number): ArmYearRow {
  const row = ARM_YEAR_ROWS.find((item) => item.year === year);
  if (!row) throw new Error(`ARM year rows are missing year ${year}`);
  return row;
}

export const ARM_YEAR_5 = armYear(EXAMPLE_SHORT_STAY_YEARS);
export const ARM_YEAR_6 = armYear(EXAMPLE_ARM_FIXED_PERIOD + 1);
export const ARM_YEAR_7 = armYear(EXAMPLE_STAY_YEARS);

export const CAP_STEPS_DURING_STAY = getWorstCaseRatePath({
  armInitialRate: EXAMPLE_ARM_INITIAL_RATE,
  armFixedPeriod: EXAMPLE_ARM_FIXED_PERIOD,
  armAdjustmentFrequency: EXAMPLE_ARM_ADJUSTMENT_FREQUENCY,
  armInitialCap: EXAMPLE_ARM_INITIAL_CAP,
  armAdjustmentCap: EXAMPLE_ARM_ADJUSTMENT_CAP,
  armLifetimeCap: EXAMPLE_ARM_LIFETIME_CAP,
  loanTerm: EXAMPLE_LOAN_TERM,
}).filter((step) => step.month <= EXAMPLE_STAY_YEARS * 12);

const firstCapStep = CAP_STEPS_DURING_STAY[0];
if (!firstCapStep) throw new Error('ARM cap path has no step during the example stay');
export const FIRST_CAP_MONTH = firstCapStep.month;

export const EXAMPLE_TIMELINE_HREF = calcHref('loan-timeline', { ...EXAMPLE_INPUTS });
export const EXAMPLE_FIVE_YEAR_HREF = calcHref('loan-timeline', {
  ...inputsForStay(EXAMPLE_SHORT_STAY_YEARS),
});

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatExampleRate(value: number): string {
  return `${Number(value.toFixed(3))}%`;
}

export const TIMELINE_GUIDE_SOURCES = [
  {
    id: 'cfpbPoints',
    label: 'Consumer Financial Protection Bureau, how to use lender credits and discount points',
    href: 'https://www.consumerfinance.gov/ask-cfpb/how-should-i-use-lender-credits-and-points-also-called-discount-points-en-136/',
  },
  {
    id: 'cfpbCaps',
    label: 'Consumer Financial Protection Bureau, what ARM rate caps are and how they work',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-are-rate-caps-with-an-adjustable-rate-mortgage-arm-and-how-do-they-work-en-1951/',
  },
  {
    id: 'cfpbCharm',
    label: 'Consumer Financial Protection Bureau, Consumer Handbook on Adjustable-Rate Mortgages',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_charm-booklet-web.pdf_202610.pdf',
  },
  {
    id: 'cfpbArm',
    label: 'Consumer Financial Protection Bureau, adjustable-rate mortgages',
    href: 'https://www.consumerfinance.gov/owning-a-home/explore/adjustable-rate-mortgages/',
  },
  {
    id: 'cfpbTerm',
    label: 'Consumer Financial Protection Bureau, loan term: 15 years or 30 years',
    href: 'https://www.consumerfinance.gov/owning-a-home/explore/understand-the-different-kinds-of-loans-available/',
  },
  {
    id: 'cfpbDti',
    label: 'Consumer Financial Protection Bureau, what is a debt-to-income ratio?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-en-1791/',
  },
  {
    id: 'cfpbToolkit',
    label: 'Consumer Financial Protection Bureau, Your home loan toolkit',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_your-home-loan-toolkit_print.pdf',
  },
  {
    id: 'fannieDti',
    label: 'Fannie Mae Selling Guide B3-6-02, debt-to-income ratios',
    href: 'https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios',
  },
  {
    id: 'freddiePmms',
    label: 'Freddie Mac Primary Mortgage Market Survey (30-year and 15-year example rates)',
    href: 'https://www.freddiemac.com/pmms',
  },
] as const;

export type TimelineGuideSourceId = (typeof TIMELINE_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: TimelineGuideSourceId): string {
  const source = TIMELINE_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

const pointsAheadAtSeven = SEVEN_YEAR_POINTS.netCost < SEVEN_YEAR_PAR.netCost;
const pointsAheadAtFive = FIVE_YEAR_POINTS.netCost < FIVE_YEAR_PAR.netCost;

export const timelineMoveGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'If I plan to sell in about seven years, should I take the loan with the lowest total cost?',
    answer:
      `Only when the payment also fits the income and the other monthly debts. In this labeled example the 15-year fixed has the lowest net cost over seven years, ${formatCurrency(SEVEN_YEAR_FIFTEEN.netCost)}, because the balance left is ${formatCurrency(SEVEN_YEAR_FIFTEEN.remainingBalance)}. The housing payment is ${formatCurrency(SEVEN_YEAR_FIFTEEN.housingPayment)}, which is ${formatShare(SEVEN_YEAR_FIFTEEN.frontEndDti)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income and ${formatShare(SEVEN_YEAR_FIFTEEN.backEndDti)} once the ${formatCurrency(EXAMPLE_OTHER_DEBTS)} of other debts are included. Both shares are over the ${HOUSING_SHARE_LINE}% and ${TOTAL_DEBT_SHARE_LINE}% planning lines, so this page does not treat the 15-year as the option to use. A lower total cost does not fix a payment the household cannot carry. These lines are for readiness in this example, not a decision on a loan.`,
  },
  {
    question: 'How do ARM adjustment caps change the payment after the fixed period?',
    answer:
      `This example is a ${EXAMPLE_ARM_PRODUCT}. The starting rate lasts ${EXAMPLE_ARM_FIXED_PERIOD} years, then the rate can change every ${EXAMPLE_ARM_ADJUSTMENT_FREQUENCY} months. The caps are ${EXAMPLE_ARM_INITIAL_CAP}/${EXAMPLE_ARM_ADJUSTMENT_CAP}/${EXAMPLE_ARM_LIFETIME_CAP}: ${EXAMPLE_ARM_INITIAL_CAP} percentage points at the first change, ${EXAMPLE_ARM_ADJUSTMENT_CAP} point at each later change, and ${EXAMPLE_ARM_LIFETIME_CAP} points above the starting rate over the life of the loan. The CFPB describes those three caps and says an initial cap of 2 or 5, a later cap of 1 or 2, and a lifetime cap of 5 are common. On the calculator's expected index of ${formatExampleRate(EXAMPLE_INDEX_RATE)} plus the ${formatExampleRate(EXAMPLE_ARM_MARGIN)} margin, the rate becomes ${formatExampleRate(ARM_ADJUSTED_RATE)} and principal and interest goes from ${formatCurrency(SEVEN_YEAR_ARM.initialPayment)} to ${formatCurrency(ARM_ADJUSTED_PAYMENT)}. That later housing payment is still inside both planning lines here. The cap-driven path does not stay there. By the end of year 6 the cap-path payment is ${formatCurrency(ARM_YEAR_6.capPayment)}, and by the end of year 7 it is ${formatCurrency(ARM_WORST_CASE_PAYMENT)} at ${formatExampleRate(ARM_WORST_CASE_RATE)}. With tax and insurance, that year-7 payment is ${formatShare(WORST_CASE_BUDGET.frontEnd)} of income and ${formatShare(WORST_CASE_BUDGET.backEnd)} with the other debts, over both lines. If this household cannot carry the payment the caps allow, this page does not treat the ARM as the option to use, even though the starting payment fits and the expected net cost is lower than the 30-year options. The index is an example input, not a forecast.`,
  },
  {
    question: 'Do discount points pay for themselves if I sell in five to seven years?',
    answer:
      `The CFPB says one point is 1% of the loan amount, paid at closing for a lower rate, and that you should compare total cost over the time you expect to keep the loan. This example pays ${formatCurrency(EXAMPLE_POINTS_COST)} up front, which is 2 points on ${formatCurrency(EXAMPLE_LOAN_AMOUNT)}, and uses ${formatExampleRate(EXAMPLE_POINTS_RATE)} instead of ${formatExampleRate(EXAMPLE_PAR_RATE)}. That half-point gap is the calculator's example spread, not a Freddie Mac quote for what two points buy. Principal and interest is ${formatCurrency(POINTS_MONTHLY_SAVINGS)} lower per month. Dividing the upfront cost by that savings is ${POINTS_BREAK_EVEN_MONTHS} months, the calculator's payment-only break-even. It does not include the lower balance. Over seven years the points net cost is ${formatCurrency(SEVEN_YEAR_POINTS.netCost)} and the par net cost is ${formatCurrency(SEVEN_YEAR_PAR.netCost)}. At five years the points net cost is ${formatCurrency(FIVE_YEAR_POINTS.netCost)} and the par net cost is ${formatCurrency(FIVE_YEAR_PAR.netCost)}. ${
        pointsAheadAtSeven && pointsAheadAtFive
          ? 'In this example the points net cost is lower than the par loan at both five and seven years.'
          : 'Run both timeframes. A shorter stay or a smaller rate drop can leave the upfront cost unrecovered.'
      } Both of those payments are inside the planning lines here. This page does not treat points as the option to use if that payment would miss the lines you can live with.`,
  },
  {
    question: 'What changes if I sell in five years, before the ARM adjusts?',
    answer:
      `At the end of year 5 in this example the ARM rate is still ${formatExampleRate(ARM_YEAR_5.expectedRate)} on the expected path and on the cap path, and the payment is still ${formatCurrency(ARM_YEAR_5.expectedPayment)}. The first change is month ${FIRST_CAP_MONTH}, which is after a five-year sale. The ARM net cost over five years is ${formatCurrency(FIVE_YEAR_ARM.netCost)}, the lowest of the four, and the payment during that stay is inside both planning lines. The 15-year payment is still over both lines, and its five-year net cost is ${formatCurrency(FIVE_YEAR_FIFTEEN.netCost)}, which is not the lowest. A sale at five years is not the same plan as a sale at seven years. If the sale slips into year 6 or 7, the caps in the previous answer apply, and the 15-year becomes the lowest net cost while its payment still does not fit. The CFPB handbook says not to count on refinancing before the rate increases.`,
  },
  {
    question: 'If a payment is under 43% of my income, does it fit my budget?',
    answer:
      `No. The loan-timeline calculator labels a back-end share up to ${CALCULATOR_COMFORTABLE_BACK_END}% as comfortable and ${CALCULATOR_COMFORTABLE_BACK_END}% to ${CALCULATOR_STRETCH_BACK_END}% as a stretch. This page uses tighter planning lines: housing at or below ${HOUSING_SHARE_LINE}% of gross income, from the CFPB home loan toolkit, and housing plus other debts at or below ${TOTAL_DEBT_SHARE_LINE}%, the Fannie Mae manual maximum before the higher band. Fannie Mae allows up to ${FANNIE_MANUAL_HIGHER_BAND}% when the credit score and reserve requirements in the Eligibility Matrix are met, and Desktop Underwriter allows up to ${FANNIE_DU_MAXIMUM}%. The CFPB says different products use different limits. In this example the 15-year back-end share is ${formatShare(SEVEN_YEAR_FIFTEEN.backEndDti)}, under ${CALCULATOR_COMFORTABLE_BACK_END}% and over ${TOTAL_DEBT_SHARE_LINE}%, and the housing share is ${formatShare(SEVEN_YEAR_FIFTEEN.frontEndDti)}, over ${HOUSING_SHARE_LINE}%. The calculator's band for that row is stretch. This page does not treat it as the option to use. A share under a published figure is not a decision on a loan.`,
  },
  {
    question: 'Are the rates in this example a rate I will be offered?',
    answer:
      `No. The 30-year rate of ${formatExampleRate(EXAMPLE_PAR_RATE)} and the 15-year rate of ${formatExampleRate(EXAMPLE_FIFTEEN_YEAR_RATE)} are the Freddie Mac PMMS figures stored as this calculator's defaults for the ${EXAMPLE_RATE_AS_OF_LABEL}. The points rate of ${formatExampleRate(EXAMPLE_POINTS_RATE)} is that 30-year figure minus ${EXAMPLE_POINTS_RATE_DROP} percentage points. The ARM starting rate of ${formatExampleRate(EXAMPLE_ARM_INITIAL_RATE)} is the calculator's stored ARM illustration. It is not a Freddie Mac PMMS series. The ${formatExampleRate(EXAMPLE_INDEX_RATE)} index and the ${formatExampleRate(EXAMPLE_ARM_MARGIN)} margin are example inputs, not a forecast. Replace every rate with the figures on the written estimate you were given.`,
  },
];
