import { calcHref } from '@/lib/guides/calcHref';
import { calculateDTI, type DTIInputs } from '@/lib/calculators/dti';
import { calculatePayoff } from '@/lib/calculators/payoff';
import { calculateRefinance } from '@/lib/calculators/refinance';
import {
  extraMonthlyToPayoffIn,
  monthlyPayment,
  remainingBalance,
  simulateExtraMonthlyPayoff,
} from '@/lib/calculators/mortgageMath';
import type { PayoffInputs, RefinanceInputs } from '@/lib/calculators/types';
import { formatCurrency } from '@/lib/format';

/** Page slug. Also the Clozable utm_content value. */
export const REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG = 'should-i-refinance-to-a-15-year-mortgage';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO = '2026-12-25';
export const REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL = 'December 25, 2026';

export const REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE =
  'Should I Refinance My 30-Year Mortgage Into a 15-Year Loan? The Higher Payment and the Extra-Payment Alternative';

export const REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION =
  'One labeled household with a $310,000 balance and 27 years left compares refinancing into a 15-year loan at a 6.0% example rate with keeping the current loan and paying $585 a month extra, including the higher payment, the closing costs, the total cost, and whether the new payment fits example income and monthly debts.';

/**
 * Total-debt planning line used on the recent guides. A share at or under this
 * line is the budget check for this example. It is not a decision on a loan.
 */
export const TOTAL_DEBT_SHARE_LINE = 36;

/** Labeled example household. Every rate below is an example. */
export const EXAMPLE_BALANCE = 310_000;
export const EXAMPLE_CURRENT_RATE = 6.75;
export const EXAMPLE_YEARS_REMAINING = 27;
export const EXAMPLE_CURRENT_TERM_MONTHS = EXAMPLE_YEARS_REMAINING * 12;
export const EXAMPLE_NEW_RATE = 6;
export const EXAMPLE_NEW_TERM_YEARS = 15;
export const EXAMPLE_NEW_TERM_MONTHS = EXAMPLE_NEW_TERM_YEARS * 12;
export const EXAMPLE_CLOSING_COSTS = 6_000;
export const EXAMPLE_NEW_LOAN_AMOUNT = EXAMPLE_BALANCE + EXAMPLE_CLOSING_COSTS;
export const EXAMPLE_PROPERTY_TAX_ANNUAL = 4_800;
export const EXAMPLE_INSURANCE_ANNUAL = 1_800;
export const EXAMPLE_MONTHLY_TAX = EXAMPLE_PROPERTY_TAX_ANNUAL / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_MONTHLY_HOUSING_EXTRAS = EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE;
export const EXAMPLE_HOA = 0;
export const EXAMPLE_MONTHLY_INCOME = 9_800;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_CAR_PAYMENT = 450;
export const EXAMPLE_STUDENT_LOAN = 200;
export const EXAMPLE_OTHER_DEBTS = EXAMPLE_CAR_PAYMENT + EXAMPLE_STUDENT_LOAN;
export const EXAMPLE_INVEST_RETURN = 7;
export const EXAMPLE_MATCH_FIFTEEN_EXTRA = 665;

export const CURRENT_PI = monthlyPayment(
  EXAMPLE_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS
);
export const CURRENT_PI_ROUNDED = Math.round(CURRENT_PI);
export const NEW_PI = monthlyPayment(EXAMPLE_NEW_LOAN_AMOUNT, EXAMPLE_NEW_RATE, EXAMPLE_NEW_TERM_MONTHS);
export const NEW_PI_ROUNDED = Math.round(NEW_PI);
export const PAYMENT_INCREASE = NEW_PI - CURRENT_PI;
export const EXAMPLE_EXTRA_MONTHLY = Math.round(PAYMENT_INCREASE);

export const EXAMPLE_REFINANCE_INPUTS: RefinanceInputs = {
  currentBalance: EXAMPLE_BALANCE,
  currentRate: EXAMPLE_CURRENT_RATE,
  currentMonthlyPayment: Number(CURRENT_PI.toFixed(2)),
  yearsRemaining: EXAMPLE_YEARS_REMAINING,
  newRate: EXAMPLE_NEW_RATE,
  newTerm: EXAMPLE_NEW_TERM_YEARS,
  closingCosts: EXAMPLE_CLOSING_COSTS,
};

export const EXAMPLE_PAYOFF_INPUTS: PayoffInputs = {
  loanAmount: EXAMPLE_BALANCE,
  interestRate: EXAMPLE_CURRENT_RATE,
  loanTerm: EXAMPLE_YEARS_REMAINING,
  extraMonthlyPayment: EXAMPLE_EXTRA_MONTHLY,
  extraAnnualPayment: 0,
  lumpSumAmount: 0,
  lumpSumYear: 0,
  investmentReturn: EXAMPLE_INVEST_RETURN,
};

export const EXAMPLE_REFINANCE_INPUT_KEYS = Object.keys(EXAMPLE_REFINANCE_INPUTS);
export const EXAMPLE_PAYOFF_INPUT_KEYS = [
  'loanAmount',
  'interestRate',
  'loanTerm',
  'extraMonthlyPayment',
  'extraAnnualPayment',
  'lumpSumAmount',
  'lumpSumYear',
  'investmentReturn',
] as const;

export const EXAMPLE_REFINANCE_HREF = calcHref('refinance', { ...EXAMPLE_REFINANCE_INPUTS });
export const EXAMPLE_PAYOFF_HREF = calcHref('payoff', {
  loanAmount: EXAMPLE_PAYOFF_INPUTS.loanAmount,
  interestRate: EXAMPLE_PAYOFF_INPUTS.interestRate,
  loanTerm: EXAMPLE_PAYOFF_INPUTS.loanTerm,
  extraMonthlyPayment: EXAMPLE_PAYOFF_INPUTS.extraMonthlyPayment ?? 0,
  extraAnnualPayment: EXAMPLE_PAYOFF_INPUTS.extraAnnualPayment ?? 0,
  lumpSumAmount: EXAMPLE_PAYOFF_INPUTS.lumpSumAmount ?? 0,
  lumpSumYear: EXAMPLE_PAYOFF_INPUTS.lumpSumYear ?? 0,
  investmentReturn: EXAMPLE_PAYOFF_INPUTS.investmentReturn ?? EXAMPLE_INVEST_RETURN,
});

export const REFINANCE_RESULT = calculateRefinance(EXAMPLE_REFINANCE_INPUTS);
export const PAYOFF_RESULT = calculatePayoff(EXAMPLE_PAYOFF_INPUTS);

export const REFI_CURRENT_PAYMENT = REFINANCE_RESULT.details.currentMonthlyPayment as number;
export const REFI_NEW_PAYMENT = REFINANCE_RESULT.details.newMonthlyPayment as number;
export const REFI_MONTHLY_SAVINGS = REFINANCE_RESULT.details.monthlySavings as number;
export const REFI_PAYMENT_INCREASE = Math.abs(REFI_MONTHLY_SAVINGS);
export const REFI_BREAK_EVEN_MONTHS = REFINANCE_RESULT.details.breakEvenMonths as number;
export const REFI_CURRENT_TOTAL_PAID = REFINANCE_RESULT.details.currentTotalPaid as number;
export const REFI_NEW_TOTAL_PAID = REFINANCE_RESULT.details.newTotalPaid as number;
export const REFI_TOTAL_SAVINGS = REFINANCE_RESULT.details.totalSavings as number;
export const REFI_INTEREST_SAVINGS = REFINANCE_RESULT.details.interestSavings as number;
export const REFI_VERDICT = REFINANCE_RESULT.details.verdict as string;
export const REFI_NEW_LOAN_AMOUNT = REFINANCE_RESULT.details.newLoanAmount as number;

export const KEEP_TOTAL_PAID_ROUNDED = Math.round(REFI_CURRENT_TOTAL_PAID);
export const REFI_TOTAL_PAID_ROUNDED = Math.round(REFI_NEW_TOTAL_PAID);
export const REFI_TOTAL_SAVINGS_ROUNDED = Math.round(REFI_TOTAL_SAVINGS);

export const EXTRA_MONTHS = PAYOFF_RESULT.details.monthsWithExtra as number;
export const EXTRA_YEARS_SAVED = PAYOFF_RESULT.details.yearsSaved as number;
export const EXTRA_INTEREST_SAVED = PAYOFF_RESULT.details.interestSaved as number;
export const EXTRA_INTEREST_SAVED_ROUNDED = Math.round(EXTRA_INTEREST_SAVED);
export const KEEP_INTEREST = PAYOFF_RESULT.details.totalInterestRegular as number;
export const KEEP_INTEREST_ROUNDED = Math.round(KEEP_INTEREST);
export const EXTRA_INTEREST = PAYOFF_RESULT.details.totalInterestWithExtra as number;
export const EXTRA_INTEREST_ROUNDED = Math.round(EXTRA_INTEREST);
export const EXTRA_TOTAL_PAID = EXAMPLE_BALANCE + EXTRA_INTEREST;
export const EXTRA_TOTAL_PAID_ROUNDED = Math.round(EXTRA_TOTAL_PAID);
export const KEEP_MONTHS = PAYOFF_RESULT.details.monthsRegular as number;

function chartBalance(year: number, key: 'regularLoan' | 'withExtraPayments'): number {
  const row = PAYOFF_RESULT.chartData?.find((item) => item.year === year);
  if (!row) throw new Error(`Missing payoff chart year ${year}`);
  return row[key] as number;
}

export const EXTRA_BALANCE_AT_YEAR_15 = chartBalance(EXAMPLE_NEW_TERM_YEARS, 'withExtraPayments');
export const KEEP_BALANCE_AT_YEAR_15 = chartBalance(EXAMPLE_NEW_TERM_YEARS, 'regularLoan');
export const KEEP_BALANCE_AT_YEAR_15_FORMULA = remainingBalance(
  EXAMPLE_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS,
  EXAMPLE_NEW_TERM_MONTHS
);

export const MATCH_FIFTEEN_FORMULA_EXTRA = extraMonthlyToPayoffIn(
  EXAMPLE_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS,
  EXAMPLE_NEW_TERM_MONTHS
);
export const MATCH_FIFTEEN_SIM = simulateExtraMonthlyPayoff(
  EXAMPLE_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS,
  EXAMPLE_MATCH_FIFTEEN_EXTRA
);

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

export const DTI_CURRENT_INPUTS = dtiInputs(CURRENT_PI_ROUNDED);
export const DTI_FIFTEEN_INPUTS = dtiInputs(NEW_PI_ROUNDED);
export const DTI_CURRENT_HREF = calcHref('dti', { ...DTI_CURRENT_INPUTS });
export const DTI_FIFTEEN_HREF = calcHref('dti', { ...DTI_FIFTEEN_INPUTS });
export const DTI_CURRENT_RESULT = calculateDTI(DTI_CURRENT_INPUTS);
export const DTI_FIFTEEN_RESULT = calculateDTI(DTI_FIFTEEN_INPUTS);

export interface BudgetRow {
  id: 'keep' | 'extra' | 'fifteen';
  label: string;
  housing: number;
  otherDebts: number;
  totalDebts: number;
  frontEnd: number;
  backEnd: number;
  fitsTotalDebtLine: boolean;
  optionalExtra: boolean;
}

function budgetRow(
  id: BudgetRow['id'],
  label: string,
  dti: ReturnType<typeof calculateDTI>,
  optionalExtra: boolean
): BudgetRow {
  const backEnd = dti.details.backEndDTI as number;
  return {
    id,
    label,
    housing: dti.details.housingCosts as number,
    otherDebts: EXAMPLE_OTHER_DEBTS,
    totalDebts: dti.details.totalMonthlyDebts as number,
    frontEnd: dti.details.frontEndDTI as number,
    backEnd,
    fitsTotalDebtLine: backEnd <= TOTAL_DEBT_SHARE_LINE,
    optionalExtra,
  };
}

export const KEEP_ROW = budgetRow(
  'keep',
  'Keep the current loan',
  DTI_CURRENT_RESULT,
  false
);
export const EXTRA_ROW = budgetRow(
  'extra',
  'Keep the current loan, add extra while paying it',
  DTI_FIFTEEN_RESULT,
  true
);
export const FIFTEEN_ROW = budgetRow(
  'fifteen',
  'Refinance to 15 years',
  DTI_FIFTEEN_RESULT,
  false
);
export const BUDGET_ROWS = [KEEP_ROW, EXTRA_ROW, FIFTEEN_ROW] as const;

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatExampleRate(value: number): string {
  const rounded = Number(value.toFixed(3));
  return Number.isInteger(rounded) ? `${rounded.toFixed(1)}%` : `${rounded}%`;
}

export function formatPi(value: number): string {
  return formatCurrency(value, 2);
}

export const REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES = [
  {
    id: 'cfpbRefinance',
    label: 'Consumer Financial Protection Bureau, Should I refinance?',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_should_i_refinance_handout.pdf',
  },
  {
    id: 'cfpbDti',
    label: 'Consumer Financial Protection Bureau, what is a debt-to-income ratio?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-en-1791/',
  },
  {
    id: 'fannieLimitedCashOut',
    label: 'Fannie Mae Selling Guide B2-1.3-02, Limited Cash-Out Refinance Transactions',
    href: 'https://selling-guide.fanniemae.com/sel/b2-1.3-02/limited-cash-out-refinance-transactions',
  },
] as const;

export type RefinanceFifteenYearGuideSourceId =
  (typeof REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: RefinanceFifteenYearGuideSourceId): string {
  const source = REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

export const refinanceFifteenYearGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'Should this example household refinance into a 15-year loan?',
    answer: `On this labeled example, the 15-year refinance lowers total paid by ${formatCurrency(REFI_TOTAL_SAVINGS_ROUNDED)} compared with keeping the current loan to term, and that figure includes the ${formatCurrency(EXAMPLE_CLOSING_COSTS)} closing costs rolled into the new loan. The required principal and interest rises by ${formatPi(REFI_PAYMENT_INCREASE)} a month, to ${formatCurrency(NEW_PI_ROUNDED)}. Keeping the current loan puts total monthly debts at ${formatShare(KEEP_ROW.backEnd)} of income, under the ${TOTAL_DEBT_SHARE_LINE}% planning line. With tax and insurance, the 15-year housing payment is ${formatCurrency(FIFTEEN_ROW.housing)}, and total monthly debts are ${formatShare(FIFTEEN_ROW.backEnd)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income, above the ${TOTAL_DEBT_SHARE_LINE}% planning line. The 15-year payment does not fit this example budget. A lower total paid does not, by itself, decide the question. A household with different income or debts can get a different result. These figures are a readiness check for this example, not a decision on a loan.`,
  },
  {
    question: 'Why is there no payment-based break-even on this refinance?',
    answer: `The usual break-even math divides closing costs by monthly savings. On this example the new payment is higher, not lower, so there are no monthly savings to divide. The refinance calculator reports no payment-based break-even for this input. Closing costs still matter: they are ${formatCurrency(EXAMPLE_CLOSING_COSTS)}, rolled into the new loan, so the new balance starts at ${formatCurrency(EXAMPLE_NEW_LOAN_AMOUNT)}.`,
  },
  {
    question: `What happens if the household keeps the current loan and pays ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra?`,
    answer: `The required principal and interest stays ${formatCurrency(CURRENT_PI_ROUNDED)}. Adding ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month pays the loan off in ${EXTRA_MONTHS} months and saves ${formatCurrency(EXTRA_INTEREST_SAVED_ROUNDED)} in interest versus keeping the current loan with no extra. After ${EXAMPLE_NEW_TERM_YEARS} years the extra-payment path still owes about ${formatCurrency(EXTRA_BALANCE_AT_YEAR_15)}, while the 15-year refinance is paid off. While the extra is paid, housing is ${formatCurrency(EXTRA_ROW.housing)} and total monthly debts are ${formatShare(EXTRA_ROW.backEnd)} of income, the same share as the 15-year payment. The extra is optional, so the household can drop back to the ${formatCurrency(KEEP_ROW.housing)} housing payment if money gets tight. The 15-year refinance makes ${formatCurrency(NEW_PI_ROUNDED)} the required principal and interest every month.`,
  },
  {
    question: 'Does a lower total paid mean the 15-year refinance fits this budget?',
    answer: `No. Total paid on the 15-year refinance is ${formatCurrency(REFI_TOTAL_PAID_ROUNDED)}, against ${formatCurrency(KEEP_TOTAL_PAID_ROUNDED)} if the current loan runs to term. The required 15-year payment still puts total monthly debts at ${formatShare(FIFTEEN_ROW.backEnd)} of income, above the ${TOTAL_DEBT_SHARE_LINE}% planning line. This page does not treat the lowest total paid as the option that fits this example household.`,
  },
  {
    question: 'What does the payoff calculator LEAST INTEREST label mean?',
    answer:
      'The payoff calculator marks the strategy with the lowest interest LEAST INTEREST in its strategy comparison. That label compares interest only. It does not weigh income, monthly debts, or whether an extra payment is optional. This page checks each payment against example income and monthly debts itself.',
  },
  {
    question: 'Are the rates in this example rates I will be offered?',
    answer: `No. The ${formatExampleRate(EXAMPLE_CURRENT_RATE)} current rate and the ${formatExampleRate(EXAMPLE_NEW_RATE)} 15-year rate are examples chosen for this illustration. None is a current market rate, an offer, or a promise. A 15-year loan does not always come with a lower rate than the current loan. Replace every rate with the figures on the written estimate you were given.`,
  },
  {
    question: 'What should I check before refinancing into a 15-year loan?',
    answer:
      'Ask what the new required payment will be, whether it fits income and monthly debts in a tight month, what the closing costs are and whether they are rolled into the loan, whether the current loan has a prepayment penalty, and whether you plan to move soon. The CFPB handout lists those kinds of questions. Also ask whether paying extra on the current loan meets the same payoff goal with more flexibility, because the extra can be reduced or stopped without missing a required payment.',
  },
];
