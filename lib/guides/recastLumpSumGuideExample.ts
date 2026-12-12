import { calcHref } from '@/lib/guides/calcHref';
import { calculateRecastVsRefi } from '@/lib/calculators/recastVsRefi';
import {
  breakEvenMonths,
  monthlyInterest,
  monthlyPayment,
  toMonthlyRate,
  FRONT_END_DTI_COMFORTABLE_PERCENT,
} from '@/lib/calculators/mortgageMath';
import type { RecastVsRefinanceInputs } from '@/lib/calculators/types';
import { formatCurrency, formatNumber } from '@/lib/format';

/** Page slug. Also the Clozable utm_content value. */
export const RECAST_GUIDE_SLUG = 'recast-refinance-or-prepay-lump-sum';

/** Visible "Last reviewed" date and Article dateModified. */
export const RECAST_GUIDE_REVIEWED_ISO = '2026-12-11';
export const RECAST_GUIDE_REVIEWED_LABEL = 'December 11, 2026';

export const RECAST_GUIDE_TITLE =
  'If I Have a Lump Sum, How Do a Recast, a Refinance, a Principal Prepayment, and Keeping the Cash Compare?';

export const RECAST_GUIDE_DESCRIPTION =
  'One labeled household runs a lump sum through a recast, a refinance, and a principal prepayment in the recast calculator, then lines those results up with keeping the cash in savings, including the payment, interest, fees, break-even, and net cost, checked against income, other debts, and an emergency reserve.';

/**
 * Planning lines used on the recent guides. Housing matches the CFPB toolkit
 * rule of thumb. The total-debt line is the Fannie Mae manual maximum before
 * the higher band.
 */
export const HOUSING_SHARE_LINE = FRONT_END_DTI_COMFORTABLE_PERCENT;
export const TOTAL_DEBT_SHARE_LINE = 36;
/** CFPB toolkit rule of thumb for recouping refinance costs from the payment drop. */
export const REFI_RULE_OF_THUMB_MONTHS = 24;

/**
 * Loan inputs match the recast calculator's starting values and are passed on
 * the link so a live rate update cannot replace the refinance rate. Income,
 * debts, taxes, insurance, and the reserve are household facts the calculator
 * does not ask for. Every rate below is an illustration, not a Freddie Mac
 * PMMS quote and not a rate or yield anyone will be offered.
 */
export const EXAMPLE_CURRENT_BALANCE = 320_000;
export const EXAMPLE_CURRENT_RATE = 6.5;
export const EXAMPLE_YEARS_REMAINING = 27;
export const EXAMPLE_LUMP_SUM = 50_000;
export const EXAMPLE_RECAST_FEE = 250;
export const EXAMPLE_NEW_RATE = 6;
export const EXAMPLE_NEW_TERM = 30;
export const EXAMPLE_CLOSING_COSTS = 6_000;
export const EXAMPLE_SAVINGS_RATE = 4;

export const EXAMPLE_HOME_VALUE = 400_000;
export const EXAMPLE_TAX_RATE = 1.2;
export const EXAMPLE_PROPERTY_TAX_ANNUAL = (EXAMPLE_HOME_VALUE * EXAMPLE_TAX_RATE) / 100;
export const EXAMPLE_INSURANCE_ANNUAL = 3_600;
export const EXAMPLE_MONTHLY_TAX = EXAMPLE_PROPERTY_TAX_ANNUAL / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_MONTHLY_HOUSING_EXTRAS = EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE;

export const EXAMPLE_MONTHLY_INCOME = 9_500;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_CAR_PAYMENT = 450;
export const EXAMPLE_OTHER_MINIMUMS = 200;
export const EXAMPLE_OTHER_DEBTS = EXAMPLE_CAR_PAYMENT + EXAMPLE_OTHER_MINIMUMS;

/** This household's own essential-cost figure, not a national rule. */
export const EXAMPLE_ESSENTIAL_MONTHLY = 6_000;
export const EXAMPLE_RESERVE_MONTHS = 3;
export const EXAMPLE_RESERVE_TARGET = EXAMPLE_ESSENTIAL_MONTHLY * EXAMPLE_RESERVE_MONTHS;
/**
 * Largest lump sum that still leaves the reserve after a recast fee.
 * Liquid savings are this amount plus the fee plus the reserve, so the
 * reserve-safe recast lands on the cushion exactly.
 */
export const EXAMPLE_RECAST_SAFE_LUMP = 35_000;
export const EXAMPLE_LIQUID_SAVINGS =
  EXAMPLE_RESERVE_TARGET + EXAMPLE_RECAST_SAFE_LUMP + EXAMPLE_RECAST_FEE;
/** Largest lump sum that still leaves the reserve after refinance closing costs. */
export const EXAMPLE_REFI_SAFE_LUMP =
  EXAMPLE_LIQUID_SAVINGS - EXAMPLE_RESERVE_TARGET - EXAMPLE_CLOSING_COSTS;

export const EXAMPLE_INPUTS: RecastVsRefinanceInputs = {
  currentBalance: EXAMPLE_CURRENT_BALANCE,
  currentRate: EXAMPLE_CURRENT_RATE,
  yearsRemaining: EXAMPLE_YEARS_REMAINING,
  lumpSumAmount: EXAMPLE_LUMP_SUM,
  recastFee: EXAMPLE_RECAST_FEE,
  newRate: EXAMPLE_NEW_RATE,
  newTerm: EXAMPLE_NEW_TERM,
  closingCosts: EXAMPLE_CLOSING_COSTS,
  savingsRate: EXAMPLE_SAVINGS_RATE,
};

/** Keys useUrlInputs reads, in the recast calculator's state order. */
export const EXAMPLE_INPUT_KEYS = Object.keys(EXAMPLE_INPUTS);

export type PathId = 'recast' | 'refinance' | 'prepay' | 'keep';

export interface PathRow {
  id: PathId;
  option: string;
  inCalculator: boolean;
  payment: number;
  /** Current payment minus this payment. Positive means the payment is lower. */
  paymentChange: number;
  interest: number;
  remainingBalance: number;
  /** Lump sum applied plus any fee or closing cost. */
  upfront: number;
  lumpApplied: number;
  extraUpfront: number;
  cashLeft: number;
  netCost: number;
  payoffMonths: number | null;
  monthsSaved: number;
  /** Rounded years the calculator card shows for a prepay. Zero for the other paths. */
  calculatorYearsSaved: number;
  lumpEndingValue: number | null;
  lumpEarnings: number | null;
  housingPayment: number;
  frontEndDti: number;
  backEndDti: number;
  fitsHousingLine: boolean;
  fitsTotalDebtLine: boolean;
  fitsBudget: boolean;
  keepsReserve: boolean;
  /** True only when the payment lines and the reserve line are both met. */
  fitsHousehold: boolean;
}

export interface LumpScenario {
  inputs: RecastVsRefinanceInputs;
  href: string;
  lumpSumAmount: number;
  currentPayment: number;
  horizonYears: number;
  rows: PathRow[];
  recast: PathRow;
  refinance: PathRow;
  prepay: PathRow;
  keep: PathRow;
  /** Lowest net cost among the three calculator paths. Keeping cash is separate. */
  calculatorLowest: PathRow;
  recastFeeBreakEvenMonths: number;
  refiBreakEvenMonths: number;
  refiVersusRecastBreakEvenMonths: number;
}

function asNumber(value: number | string, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Expected a number for ${label}`);
  }
  return value;
}

function roundShare(amount: number, income: number): number {
  return Math.round((amount / income) * 1000) / 10;
}

function cashLeftAfter(lumpApplied: number, extraUpfront: number): number {
  return EXAMPLE_LIQUID_SAVINGS - lumpApplied - extraUpfront;
}

interface BudgetFields {
  housingPayment: number;
  frontEndDti: number;
  backEndDti: number;
  fitsHousingLine: boolean;
  fitsTotalDebtLine: boolean;
  fitsBudget: boolean;
}

export function budgetForPrincipalAndInterest(principalAndInterest: number): BudgetFields {
  const housingPayment = Math.round(principalAndInterest + EXAMPLE_MONTHLY_HOUSING_EXTRAS);
  const frontEndDti = roundShare(housingPayment, EXAMPLE_MONTHLY_INCOME);
  const backEndDti = roundShare(housingPayment + EXAMPLE_OTHER_DEBTS, EXAMPLE_MONTHLY_INCOME);
  const fitsHousingLine = frontEndDti <= HOUSING_SHARE_LINE;
  const fitsTotalDebtLine = backEndDti <= TOTAL_DEBT_SHARE_LINE;
  return {
    housingPayment,
    frontEndDti,
    backEndDti,
    fitsHousingLine,
    fitsTotalDebtLine,
    fitsBudget: fitsHousingLine && fitsTotalDebtLine,
  };
}

/**
 * The current loan if the lump sum stays in savings. Same monthly loop as
 * calculateRecastVsRefi: compound the side account, then pay the scheduled
 * amount. The payment equals the budget, so the side account only moves if a
 * final payment is smaller than the scheduled amount.
 */
function simulateUntouchedLoan(inputs: RecastVsRefinanceInputs) {
  const horizonMonths = inputs.yearsRemaining * 12;
  const scheduledPayment = monthlyPayment(inputs.currentBalance, inputs.currentRate, horizonMonths);
  const sr = toMonthlyRate(inputs.savingsRate);
  let balance = Math.max(0, inputs.currentBalance);
  let interestPaid = 0;
  let totalPaid = 0;
  let sideAccount = 0;
  let sideDeposits = 0;
  let payoffMonths: number | null = balance === 0 ? 0 : null;

  for (let month = 1; month <= horizonMonths; month += 1) {
    sideAccount *= 1 + sr;
    let actualPayment = 0;
    if (balance > 0.005) {
      const interest = monthlyInterest(balance, inputs.currentRate);
      actualPayment = Math.min(scheduledPayment, balance + interest);
      interestPaid += interest;
      balance = balance + interest - actualPayment;
      totalPaid += actualPayment;
      if (balance <= 0.005) {
        balance = 0;
        payoffMonths = month;
      }
    }
    sideAccount += scheduledPayment - actualPayment;
    sideDeposits += scheduledPayment - actualPayment;
  }

  const cashFlowEarnings = sideAccount - sideDeposits;
  return {
    payment: scheduledPayment,
    interestPaid,
    remainingBalance: balance,
    payoffMonths,
    netCost: totalPaid + balance - cashFlowEarnings,
  };
}

/** Monthly compound growth of a lump sum held for the whole horizon. */
export function lumpSumEndingValue(amount: number, annualRate: number, months: number): number {
  const sr = toMonthlyRate(annualRate);
  let value = amount;
  for (let month = 0; month < months; month += 1) value *= 1 + sr;
  return value;
}

function withHousehold(
  partial: Omit<
    PathRow,
    | 'housingPayment'
    | 'frontEndDti'
    | 'backEndDti'
    | 'fitsHousingLine'
    | 'fitsTotalDebtLine'
    | 'fitsBudget'
    | 'keepsReserve'
    | 'fitsHousehold'
  >
): PathRow {
  const budget = budgetForPrincipalAndInterest(partial.payment);
  const keepsReserve = partial.cashLeft >= EXAMPLE_RESERVE_TARGET;
  return {
    ...partial,
    ...budget,
    keepsReserve,
    fitsHousehold: budget.fitsBudget && keepsReserve,
  };
}

export function buildLumpScenario(lumpSumAmount: number): LumpScenario {
  const inputs: RecastVsRefinanceInputs = { ...EXAMPLE_INPUTS, lumpSumAmount };
  const result = calculateRecastVsRefi(inputs);
  const details = result.details;
  const currentPayment = asNumber(details.currentPayment, 'currentPayment');
  const horizonYears = asNumber(details.horizonYears, 'horizonYears');
  const horizonMonths = inputs.yearsRemaining * 12;
  const reducedBalance = Math.max(0, inputs.currentBalance - lumpSumAmount);
  const currentUnrounded = monthlyPayment(inputs.currentBalance, inputs.currentRate, horizonMonths);
  const recastUnrounded = monthlyPayment(reducedBalance, inputs.currentRate, horizonMonths);
  const refiUnrounded = monthlyPayment(reducedBalance, inputs.newRate, inputs.newTerm * 12);

  const recastPayment = asNumber(details.recastPayment, 'recastPayment');
  const refiPayment = asNumber(details.refiPayment, 'refiPayment');
  const prepayMonthsSaved = asNumber(details.prepayMonthsSaved, 'prepayMonthsSaved');

  const untouched = simulateUntouchedLoan(inputs);
  const lumpEnd = lumpSumEndingValue(lumpSumAmount, inputs.savingsRate, horizonMonths);
  const lumpEarnings = lumpEnd - lumpSumAmount;

  const recast = withHousehold({
    id: 'recast',
    option: 'Recast',
    inCalculator: true,
    payment: recastPayment,
    paymentChange: currentPayment - recastPayment,
    interest: asNumber(details.recastInterest, 'recastInterest'),
    remainingBalance: asNumber(details.recastRemainingBalance, 'recastRemainingBalance'),
    lumpApplied: lumpSumAmount,
    extraUpfront: inputs.recastFee,
    upfront: lumpSumAmount + inputs.recastFee,
    cashLeft: cashLeftAfter(lumpSumAmount, inputs.recastFee),
    netCost: asNumber(details.recastNetCost, 'recastNetCost'),
    payoffMonths: horizonMonths,
    monthsSaved: 0,
    calculatorYearsSaved: 0,
    lumpEndingValue: null,
    lumpEarnings: null,
  });

  const refinance = withHousehold({
    id: 'refinance',
    option: 'Refinance',
    inCalculator: true,
    payment: refiPayment,
    paymentChange: currentPayment - refiPayment,
    interest: asNumber(details.refiInterest, 'refiInterest'),
    remainingBalance: asNumber(details.refiRemainingBalance, 'refiRemainingBalance'),
    lumpApplied: lumpSumAmount,
    extraUpfront: inputs.closingCosts,
    upfront: lumpSumAmount + inputs.closingCosts,
    cashLeft: cashLeftAfter(lumpSumAmount, inputs.closingCosts),
    netCost: asNumber(details.refiNetCost, 'refiNetCost'),
    payoffMonths: null,
    monthsSaved: 0,
    calculatorYearsSaved: 0,
    lumpEndingValue: null,
    lumpEarnings: null,
  });

  const prepay = withHousehold({
    id: 'prepay',
    option: 'Prepay Only',
    inCalculator: true,
    payment: currentPayment,
    paymentChange: 0,
    interest: asNumber(details.prepayInterest, 'prepayInterest'),
    remainingBalance: asNumber(details.prepayRemainingBalance, 'prepayRemainingBalance'),
    lumpApplied: lumpSumAmount,
    extraUpfront: 0,
    upfront: lumpSumAmount,
    cashLeft: cashLeftAfter(lumpSumAmount, 0),
    netCost: asNumber(details.prepayNetCost, 'prepayNetCost'),
    payoffMonths: horizonMonths - prepayMonthsSaved,
    monthsSaved: prepayMonthsSaved,
    calculatorYearsSaved: Math.round(prepayMonthsSaved / 12),
    lumpEndingValue: null,
    lumpEarnings: null,
  });

  const keep = withHousehold({
    id: 'keep',
    option: 'Keep the lump sum in savings',
    inCalculator: false,
    payment: Math.round(untouched.payment),
    paymentChange: 0,
    interest: Math.round(untouched.interestPaid),
    remainingBalance: Math.round(untouched.remainingBalance),
    lumpApplied: 0,
    extraUpfront: 0,
    upfront: 0,
    cashLeft: cashLeftAfter(0, 0),
    netCost: Math.round(untouched.netCost - lumpEarnings),
    payoffMonths: untouched.payoffMonths,
    monthsSaved: 0,
    calculatorYearsSaved: 0,
    lumpEndingValue: Math.round(lumpEnd),
    lumpEarnings: Math.round(lumpEarnings),
  });

  const rows = [recast, refinance, prepay, keep];
  const calculatorRows = rows.filter((row) => row.inCalculator);
  const calculatorLowest = calculatorRows.reduce((lowest, row) =>
    row.netCost < lowest.netCost ? row : lowest
  );

  return {
    inputs,
    href: calcHref('recast-vs-refi', { ...inputs }),
    lumpSumAmount,
    currentPayment,
    horizonYears,
    rows,
    recast,
    refinance,
    prepay,
    keep,
    calculatorLowest,
    recastFeeBreakEvenMonths: breakEvenMonths(inputs.recastFee, currentUnrounded - recastUnrounded),
    refiBreakEvenMonths: breakEvenMonths(inputs.closingCosts, currentUnrounded - refiUnrounded),
    refiVersusRecastBreakEvenMonths: breakEvenMonths(
      inputs.closingCosts - inputs.recastFee,
      recastUnrounded - refiUnrounded
    ),
  };
}

export const FULL_SCENARIO = buildLumpScenario(EXAMPLE_LUMP_SUM);
export const RECAST_SAFE_SCENARIO = buildLumpScenario(EXAMPLE_RECAST_SAFE_LUMP);
export const REFI_SAFE_SCENARIO = buildLumpScenario(EXAMPLE_REFI_SAFE_LUMP);

export const EXAMPLE_FULL_HREF = FULL_SCENARIO.href;
export const EXAMPLE_RECAST_SAFE_HREF = RECAST_SAFE_SCENARIO.href;
export const EXAMPLE_REFI_SAFE_HREF = REFI_SAFE_SCENARIO.href;

export function formatExampleRate(rate: number): string {
  return `${rate.toFixed(1)}%`;
}

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatBreakEvenMonths(months: number): string {
  if (!Number.isFinite(months)) return 'no payment break-even';
  return `${formatNumber(months, 1)} months`;
}

export const RECAST_GUIDE_SOURCES = [
  {
    id: 'fannieCurtailment',
    label:
      'Fannie Mae Servicing Guide C-1.2-01, Processing Additional Principal Payments (revised November 13, 2024)',
    href: 'https://servicing-guide.fanniemae.com/svc/c-1.2-01/processing-additional-principal-payments',
  },
  {
    id: 'fannieRecastJobAid',
    label: 'Fannie Mae, Processing a Principal Curtailment on a Recast Loan',
    href: 'https://singlefamily.fanniemae.com/job-aid/loan-delivery/topic/processing_a_principal_curtailment_on_a_recast_loan.htm',
  },
  {
    id: 'freddieRecast',
    label: 'Freddie Mac Seller/Servicer Guide section 8103.7, the section named for a P&I recast',
    href: 'https://guide.freddiemac.com/app/guide/section/8103.7',
  },
  {
    id: 'freddieRecastCode',
    label: 'Freddie Mac Seller/Servicer Guide, loan-level reporting exception code 91 (P&I Recast), section 8103.7',
    href: 'https://guide.freddiemac.com/app/guide/content/a_id/1004033',
  },
  {
    id: 'cfpbToolkit',
    label: 'Consumer Financial Protection Bureau, Your home loan toolkit (August 2026)',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_your-home-loan-toolkit_print_2026-08.pdf',
  },
  {
    id: 'cfpbEmergency',
    label: 'Consumer Financial Protection Bureau, An essential guide to building an emergency fund',
    href: 'https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/',
  },
  {
    id: 'cfpbDti',
    label: 'Consumer Financial Protection Bureau, what is a debt-to-income ratio?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-why-is-43-the-magic-number-en-1791/',
  },
  {
    id: 'fannieDti',
    label: 'Fannie Mae Selling Guide B3-6-02, debt-to-income ratios',
    href: 'https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios',
  },
  {
    id: 'cfpbRefinance',
    label: 'Consumer Financial Protection Bureau, Should I refinance?',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_should_i_refinance_handout.pdf',
  },
] as const;

export type RecastGuideSourceId = (typeof RECAST_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: RecastGuideSourceId): string {
  const source = RECAST_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

const full = FULL_SCENARIO;
const recastSafe = RECAST_SAFE_SCENARIO;
const refiSafe = REFI_SAFE_SCENARIO;

export const recastLumpSumGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'If prepay has the lowest net cost, should I put the lump sum on the principal?',
    answer: `Only when the payment still fits and the reserve still fits. In this labeled example, prepay has the lowest calculator net cost over ${full.horizonYears} years, ${formatCurrency(full.prepay.netCost)}. The payment stays ${formatCurrency(full.prepay.payment)}. With tax and insurance that is ${formatCurrency(full.prepay.housingPayment)}, ${formatShare(full.prepay.frontEndDti)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income and ${formatShare(full.prepay.backEndDti)} once the ${formatCurrency(EXAMPLE_OTHER_DEBTS)} of other debts are included. Both shares are over the ${HOUSING_SHARE_LINE}% and ${TOTAL_DEBT_SHARE_LINE}% planning lines, so this page does not treat prepay as the option to use. A lower net cost does not fix a payment the household cannot carry. These lines are for readiness in this example, not a decision on a loan.`,
  },
  {
    question: 'What is a mortgage recast, and will my servicer do one?',
    answer: `A recast, which Fannie Mae calls a re-amortization after a principal curtailment, applies a lump sum to principal and then recalculates the principal and interest payment on the remaining balance at the same note rate for the remaining term. Fannie Mae Servicing Guide C-1.2-01 says the servicer must apply a principal curtailment the borrower identifies on a current loan. The same topic describes the steps, including Form 181, when the borrower asks for a re-amortization after a substantial curtailment. Fannie Mae's recast job aid says the servicer may agree to reduce the principal and interest payment only, using the current unpaid balance, the current rate, and the remaining term. Freddie Mac's guide section 8103.7 is the section its reporting table names for exception code 91, P&I Recast, when that payment changes. Those pages do not publish a dollar fee or a dollar minimum. Servicers set both. The ${formatCurrency(EXAMPLE_RECAST_FEE)} fee and the ${formatCurrency(EXAMPLE_LUMP_SUM)} lump sum in this example are the calculator's starting values, not a published charge. Fannie Mae and Freddie Mac sections cover conventional loans those investors deal with. They are not FHA or VA rules. Servicers generally do not offer this lump-sum recast on FHA or VA loans. Ask the servicer before you plan on one. This example is a conventional loan, and this page does not treat an FHA or VA recast as available.`,
  },
  {
    question: 'How do I read the refinance break-even if I also pay a lump sum?',
    answer: `Divide the closing costs by the drop in the principal and interest payment. That is the payment-only break-even. It ignores the balance still owed if the new term runs past the old one. In this example the full ${formatCurrency(EXAMPLE_LUMP_SUM)} refinance uses an illustration rate of ${formatExampleRate(EXAMPLE_NEW_RATE)} against an illustration note rate of ${formatExampleRate(EXAMPLE_CURRENT_RATE)}, with ${formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs. The payment falls by ${formatCurrency(full.refinance.paymentChange)}, and the payment-only break-even is ${formatBreakEvenMonths(full.refiBreakEvenMonths)}. The CFPB home loan toolkit calls about two years a common rule of thumb for covering refinance costs with the payment drop. ${formatBreakEvenMonths(full.refiBreakEvenMonths)} is inside that window. At year ${full.horizonYears} the refinance still owes ${formatCurrency(full.refinance.remainingBalance)}, because the new term is ${EXAMPLE_NEW_TERM} years and the old loan had ${EXAMPLE_YEARS_REMAINING} years left. The CFPB refinance handout says a move in the next few years can leave the costs unrecovered. This page does not treat that payment-only break-even as the whole cost. The half-point gap is an illustration, not a rate you will be offered. Run the rate on your Loan Estimate.`,
  },
  {
    question: 'What if the lump sum is also my emergency reserve?',
    answer: `Then this page does not treat the full lump sum as the option to use. The CFPB says an emergency fund is cash set aside for unplanned expenses, that the amount depends on your situation, and that it should stay somewhere you can reach. This household counts ${formatCurrency(EXAMPLE_ESSENTIAL_MONTHLY)} a month of essential costs and holds ${EXAMPLE_RESERVE_MONTHS} months, ${formatCurrency(EXAMPLE_RESERVE_TARGET)}. Liquid savings are ${formatCurrency(EXAMPLE_LIQUID_SAVINGS)}, and ${formatCurrency(EXAMPLE_LUMP_SUM)} of that is the lump sum in the calculator. Paying the full lump sum and the ${formatCurrency(EXAMPLE_RECAST_FEE)} recast fee leaves ${formatCurrency(full.recast.cashLeft)}. Paying it and the ${formatCurrency(EXAMPLE_CLOSING_COSTS)} refinance closing costs leaves ${formatCurrency(full.refinance.cashLeft)}. Both are under the reserve line. Keeping the lump sum leaves ${formatCurrency(full.keep.cashLeft)}, and the payment stays over both planning lines. Cash that meets the reserve and a payment that misses the lines is not a complete fit either.`,
  },
  {
    question: 'Can I recast or refinance a smaller amount and still keep a reserve?',
    answer: `Yes, if the cash left after the lump sum and the fee or closing costs is still at the reserve you set. Here, ${formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)} plus the ${formatCurrency(EXAMPLE_RECAST_FEE)} fee leaves ${formatCurrency(recastSafe.recast.cashLeft)}, which meets the ${formatCurrency(EXAMPLE_RESERVE_TARGET)} line. That recast payment is ${formatCurrency(recastSafe.recast.payment)}, ${formatShare(recastSafe.recast.frontEndDti)} of income for housing and ${formatShare(recastSafe.recast.backEndDti)} with the other debts, inside both lines. The same ${formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)} sent to a refinance also pays ${formatCurrency(EXAMPLE_CLOSING_COSTS)} in closing costs and leaves ${formatCurrency(recastSafe.refinance.cashLeft)}, under the reserve line, so this page does not treat that refinance as the option to use. A refinance lump sum of ${formatCurrency(EXAMPLE_REFI_SAFE_LUMP)} leaves ${formatCurrency(refiSafe.refinance.cashLeft)} after closing costs. Its payment is ${formatCurrency(refiSafe.refinance.payment)}, inside both lines, and its net cost is ${formatCurrency(refiSafe.refinance.netCost)} against ${formatCurrency(recastSafe.recast.netCost)} for the reserve-safe recast. This page does not treat the lower net cost as the only path that fits. One path keeps the note. The other replaces it.`,
  },
  {
    question: 'Are the rates in this example a rate I will be offered?',
    answer: `No. The note rate of ${formatExampleRate(EXAMPLE_CURRENT_RATE)}, the refinance rate of ${formatExampleRate(EXAMPLE_NEW_RATE)}, and the savings yield of ${formatExampleRate(EXAMPLE_SAVINGS_RATE)} are the starting values stored in the recast calculator. They are illustrations. They are not a Freddie Mac Primary Mortgage Market Survey quote, not a savings-account yield, and not a rate you will be offered. Replace them with the note you already have, the rate on a written Loan Estimate, and a yield you are willing to assume. The payment lines and the reserve line do not depend on that yield. The net cost does.`,
  },
];
