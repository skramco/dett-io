import { calcHref } from '@/lib/guides/calcHref';
import { calculateDTI } from '@/lib/calculators/dti';
import { calculatePayoff } from '@/lib/calculators/payoff';
import type { PayoffInputs } from '@/lib/calculators/types';
import type { DTIInputs } from '@/lib/calculators/dti';
import { formatCurrency } from '@/lib/format';

/** Page slug. Also the Clozable utm_content value. */
export const CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG = 'pay-off-car-loan-early-or-invest';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO = '2026-12-18';
export const CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL = 'December 18, 2026';

export const CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE =
  'Should I Pay Off My Car Loan Early or Invest the Extra Money?';

export const CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION =
  'One labeled household with a $24,000 car loan at a 6.5% example rate compares paying $200 a month extra with investing that money, including interest saved, months to payoff, and whether the bigger payment fits example income and monthly debts.';

/**
 * Total-debt planning line used on the recent guides. A share at or under this
 * line is the budget check for this example. It is not a decision on a loan.
 */
export const TOTAL_DEBT_SHARE_LINE = 36;

/** Labeled example household. Every rate and return below is an example. */
export const EXAMPLE_MONTHLY_INCOME = 8_000;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_RENT = 1_650;
export const EXAMPLE_LOAN_AMOUNT = 24_000;
export const EXAMPLE_RATE = 6.5;
export const EXAMPLE_TERM_YEARS = 5;
export const EXAMPLE_TERM_MONTHS = EXAMPLE_TERM_YEARS * 12;
export const EXAMPLE_STUDENT_LOAN = 275;
export const EXAMPLE_CARD_MINIMUMS = 125;
export const EXAMPLE_EXTRA_MONTHLY = 200;
export const EXAMPLE_EXTRA_MONTHLY_VARIANT = 600;
export const EXAMPLE_INVEST_RETURN = 7;
export const EXAMPLE_INVEST_RETURN_LOW = 5;
export const EXAMPLE_RATE_HIGH = 7.5;

function payoffInputs(
  extraMonthlyPayment: number,
  interestRate = EXAMPLE_RATE,
  investmentReturn = EXAMPLE_INVEST_RETURN
): PayoffInputs {
  return {
    loanAmount: EXAMPLE_LOAN_AMOUNT,
    interestRate,
    loanTerm: EXAMPLE_TERM_YEARS,
    extraMonthlyPayment,
    extraAnnualPayment: 0,
    lumpSumAmount: 0,
    lumpSumYear: 0,
    investmentReturn,
  };
}

export const EXAMPLE_PAYOFF_INPUTS = payoffInputs(EXAMPLE_EXTRA_MONTHLY);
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

export const EXAMPLE_PAYOFF_HREF = calcHref('payoff', { ...EXAMPLE_PAYOFF_INPUTS });
export const EXAMPLE_PAYOFF_600_HREF = calcHref('payoff', {
  ...payoffInputs(EXAMPLE_EXTRA_MONTHLY_VARIANT),
});
export const EXAMPLE_PAYOFF_RETURN_5_HREF = calcHref('payoff', {
  ...payoffInputs(EXAMPLE_EXTRA_MONTHLY, EXAMPLE_RATE, EXAMPLE_INVEST_RETURN_LOW),
});
export const EXAMPLE_PAYOFF_RATE_75_HREF = calcHref('payoff', {
  ...payoffInputs(EXAMPLE_EXTRA_MONTHLY, EXAMPLE_RATE_HIGH, EXAMPLE_INVEST_RETURN),
});

/** Same engine the calculator page runs, so the guide and the page agree. */
export const REGULAR_RESULT = calculatePayoff(payoffInputs(0));
export const EXTRA_200_RESULT = calculatePayoff(EXAMPLE_PAYOFF_INPUTS);
export const EXTRA_600_RESULT = calculatePayoff(payoffInputs(EXAMPLE_EXTRA_MONTHLY_VARIANT));
export const RETURN_5_RESULT = calculatePayoff(
  payoffInputs(EXAMPLE_EXTRA_MONTHLY, EXAMPLE_RATE, EXAMPLE_INVEST_RETURN_LOW)
);
export const RATE_75_RESULT = calculatePayoff(
  payoffInputs(EXAMPLE_EXTRA_MONTHLY, EXAMPLE_RATE_HIGH, EXAMPLE_INVEST_RETURN)
);

export const REGULAR_PAYMENT = REGULAR_RESULT.details.regularMonthlyPayment as number;
export const REGULAR_PAYMENT_ROUNDED = Math.round(REGULAR_PAYMENT);
export const REGULAR_MONTHS = REGULAR_RESULT.details.monthsRegular as number;
export const REGULAR_TOTAL_INTEREST = REGULAR_RESULT.details.totalInterestRegular as number;

export const EXTRA_200_MONTHS = EXTRA_200_RESULT.details.monthsWithExtra as number;
export const EXTRA_200_MONTHS_SAVED = EXTRA_200_RESULT.details.monthsSaved as number;
export const EXTRA_200_INTEREST_SAVED = EXTRA_200_RESULT.details.interestSaved as number;
export const EXTRA_200_PREPAY_PORTFOLIO = EXTRA_200_RESULT.details.prepayPortfolio as number;
export const EXTRA_200_INVEST_PORTFOLIO = EXTRA_200_RESULT.details.investPortfolio as number;
export const EXTRA_200_INVEST_AHEAD = EXTRA_200_RESULT.details.netWorthDifference as number;

export const EXTRA_600_MONTHS = EXTRA_600_RESULT.details.monthsWithExtra as number;
export const EXTRA_600_INTEREST_SAVED = EXTRA_600_RESULT.details.interestSaved as number;
export const EXTRA_600_PREPAY_PORTFOLIO = EXTRA_600_RESULT.details.prepayPortfolio as number;
export const EXTRA_600_INVEST_PORTFOLIO = EXTRA_600_RESULT.details.investPortfolio as number;
export const EXTRA_600_INVEST_AHEAD = EXTRA_600_RESULT.details.netWorthDifference as number;

export const RETURN_5_PREPAY_PORTFOLIO = RETURN_5_RESULT.details.prepayPortfolio as number;
export const RETURN_5_INVEST_PORTFOLIO = RETURN_5_RESULT.details.investPortfolio as number;
export const RETURN_5_PREPAY_AHEAD = Math.abs(RETURN_5_RESULT.details.netWorthDifference as number);

export const RATE_75_PAYMENT = RATE_75_RESULT.details.regularMonthlyPayment as number;
export const RATE_75_PREPAY_PORTFOLIO = RATE_75_RESULT.details.prepayPortfolio as number;
export const RATE_75_INVEST_PORTFOLIO = RATE_75_RESULT.details.investPortfolio as number;
export const RATE_75_PREPAY_AHEAD = Math.abs(RATE_75_RESULT.details.netWorthDifference as number);

export const EXTRA_200_PAYMENT = REGULAR_PAYMENT + EXAMPLE_EXTRA_MONTHLY;
export const EXTRA_600_PAYMENT = REGULAR_PAYMENT + EXAMPLE_EXTRA_MONTHLY_VARIANT;
export const EXTRA_200_PAYMENT_ROUNDED = REGULAR_PAYMENT_ROUNDED + EXAMPLE_EXTRA_MONTHLY;
export const EXTRA_600_PAYMENT_ROUNDED = REGULAR_PAYMENT_ROUNDED + EXAMPLE_EXTRA_MONTHLY_VARIANT;

function dtiInputs(carPayments: number): DTIInputs {
  return {
    monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
    mortgagePayment: EXAMPLE_RENT,
    propertyTax: 0,
    homeInsurance: 0,
    hoaFees: 0,
    carPayments,
    studentLoans: EXAMPLE_STUDENT_LOAN,
    creditCardMinimums: EXAMPLE_CARD_MINIMUMS,
    personalLoans: 0,
    childSupport: 0,
    otherDebts: 0,
  };
}

export const DTI_TODAY_INPUTS = dtiInputs(REGULAR_PAYMENT_ROUNDED);
export const DTI_EXTRA_200_INPUTS = dtiInputs(EXTRA_200_PAYMENT_ROUNDED);
export const DTI_EXTRA_600_INPUTS = dtiInputs(EXTRA_600_PAYMENT_ROUNDED);

export const DTI_TODAY_HREF = calcHref('dti', { ...DTI_TODAY_INPUTS });
export const DTI_EXTRA_200_HREF = calcHref('dti', { ...DTI_EXTRA_200_INPUTS });
export const DTI_EXTRA_600_HREF = calcHref('dti', { ...DTI_EXTRA_600_INPUTS });

export const DTI_TODAY_RESULT = calculateDTI(DTI_TODAY_INPUTS);
export const DTI_EXTRA_200_RESULT = calculateDTI(DTI_EXTRA_200_INPUTS);
export const DTI_EXTRA_600_RESULT = calculateDTI(DTI_EXTRA_600_INPUTS);

function roundShare(amount: number, income: number): number {
  return Math.round((amount / income) * 1000) / 10;
}

export interface BudgetStage {
  id: 'today' | 'extra200' | 'extra600';
  label: string;
  rent: number;
  carPayment: number;
  otherDebts: number;
  totalDebts: number;
  share: number;
  left: number;
  /** True when total debts are at or under the 36% planning line. */
  fitsPlanningLine: boolean;
}

function budgetStage(
  id: BudgetStage['id'],
  label: string,
  carPayment: number
): BudgetStage {
  const otherDebts = carPayment + EXAMPLE_STUDENT_LOAN + EXAMPLE_CARD_MINIMUMS;
  const totalDebts = EXAMPLE_RENT + otherDebts;
  const share = roundShare(totalDebts, EXAMPLE_MONTHLY_INCOME);
  return {
    id,
    label,
    rent: EXAMPLE_RENT,
    carPayment,
    otherDebts,
    totalDebts,
    share,
    left: EXAMPLE_MONTHLY_INCOME - totalDebts,
    fitsPlanningLine: share <= TOTAL_DEBT_SHARE_LINE,
  };
}

export const TODAY_BUDGET = budgetStage('today', 'Today', REGULAR_PAYMENT);
export const EXTRA_200_BUDGET = budgetStage(
  'extra200',
  `With ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra`,
  EXTRA_200_PAYMENT
);
export const EXTRA_600_BUDGET = budgetStage(
  'extra600',
  `With ${formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra`,
  EXTRA_600_PAYMENT
);

export const BUDGET_STAGES = [TODAY_BUDGET, EXTRA_200_BUDGET, EXTRA_600_BUDGET] as const;

export interface PayoffRow {
  id: 'regular' | 'extra200' | 'extra600';
  label: string;
  monthsToPayoff: number;
  interestSaved: number | null;
  year5Note: string;
}

export const PAYOFF_ROWS: PayoffRow[] = [
  {
    id: 'regular',
    label: 'Regular schedule',
    monthsToPayoff: REGULAR_MONTHS,
    interestSaved: null,
    year5Note: 'Loan runs the full term. No extra money is invested.',
  },
  {
    id: 'extra200',
    label: `Pay ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra`,
    monthsToPayoff: EXTRA_200_MONTHS,
    interestSaved: EXTRA_200_INTEREST_SAVED,
    year5Note: `Prepaying ends at ${formatCurrency(EXTRA_200_PREPAY_PORTFOLIO, 2)}. Investing the extra ends at ${formatCurrency(EXTRA_200_INVEST_PORTFOLIO, 2)}. Investing is ${formatCurrency(EXTRA_200_INVEST_AHEAD, 2)} ahead.`,
  },
  {
    id: 'extra600',
    label: `Pay ${formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra`,
    monthsToPayoff: EXTRA_600_MONTHS,
    interestSaved: EXTRA_600_INTEREST_SAVED,
    year5Note: `Investing is ${formatCurrency(EXTRA_600_INVEST_AHEAD, 2)} ahead. This payment does not fit this example budget.`,
  },
];

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatExampleRate(value: number): string {
  return `${value.toFixed(1)}%`;
}

export const CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES = [
  {
    id: 'cfpbPrepay',
    label: 'Consumer Financial Protection Bureau, Can I prepay my loan at any time without penalty?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/can-i-prepay-my-loan-at-any-time-without-penalty-en-843/',
  },
  {
    id: 'cfpbInterest',
    label:
      "Consumer Financial Protection Bureau, What's the difference between a simple interest rate and precomputed interest on an auto loan?",
    href: 'https://www.consumerfinance.gov/ask-cfpb/whats-the-difference-between-a-simple-interest-rate-and-precomputed-interest-on-an-auto-loan-en-841/',
  },
  {
    id: 'cfpbPrincipal',
    label:
      'Consumer Financial Protection Bureau, Is it better to pay off the interest or principal on my auto loan?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/is-it-better-to-pay-off-the-interest-or-principal-on-my-auto-loan-en-845/',
  },
  {
    id: 'cfpbEmergency',
    label: 'Consumer Financial Protection Bureau, An essential guide to building an emergency fund.',
    href: 'https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/',
  },
  {
    id: 'investorRisk',
    label: 'Investor.gov, Risk and return.',
    href: 'https://www.investor.gov/additional-resources/information/youth/teachers-classroom-resources/risk-and-return',
  },
] as const;

export type CarLoanPayoffOrInvestSourceId =
  (typeof CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: CarLoanPayoffOrInvestSourceId): string {
  const source = CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

export const carLoanPayoffOrInvestGuideFaqs: { question: string; answer: string }[] = [
  {
    question: `Does paying ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra fit this example household?`,
    answer: `In this labeled example, yes. Today, total monthly debts are ${formatCurrency(TODAY_BUDGET.totalDebts, 2)}, ${formatShare(TODAY_BUDGET.share)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income. With ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra, total monthly debts are ${formatCurrency(EXTRA_200_BUDGET.totalDebts, 2)}, ${formatShare(EXTRA_200_BUDGET.share)} of income, under the ${TOTAL_DEBT_SHARE_LINE}% planning line. The ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra plan fits this example household. A household with a different income, rent, or debt load can get a different result. These figures are a readiness check for this example, not a decision on a loan.`,
  },
  {
    question: `Does the ${formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra plan fit this example budget?`,
    answer: `No. With ${formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra, total monthly debts are ${formatCurrency(EXTRA_600_BUDGET.totalDebts, 2)}, ${formatShare(EXTRA_600_BUDGET.share)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income, above the ${TOTAL_DEBT_SHARE_LINE}% planning line. That plan saves ${formatCurrency(EXTRA_600_INTEREST_SAVED, 2)} of interest and pays the loan off in ${EXTRA_600_MONTHS} months, but the bigger payment does not fit this example budget. A lower interest total does not, by itself, decide the question.`,
  },
  {
    question: 'Does investing the extra money come out ahead in this example?',
    answer: `On the ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra plan, with the ${formatExampleRate(EXAMPLE_INVEST_RETURN)} example return, investing ends ${formatCurrency(EXTRA_200_INVEST_AHEAD, 2)} ahead at year ${EXAMPLE_TERM_YEARS}. Prepaying ends at ${formatCurrency(EXTRA_200_PREPAY_PORTFOLIO, 2)}, and investing ends at ${formatCurrency(EXTRA_200_INVEST_PORTFOLIO, 2)}. The calculator assumes that after payoff the freed-up payment is also invested. The dollar gap is small. If the example return is ${formatExampleRate(EXAMPLE_INVEST_RETURN_LOW)}, prepaying is ${formatCurrency(RETURN_5_PREPAY_AHEAD, 2)} ahead. If the example car loan rate is ${formatExampleRate(EXAMPLE_RATE_HIGH)}, prepaying is ${formatCurrency(RATE_75_PREPAY_AHEAD, 2)} ahead. This page does not pick a winner for every household.`,
  },
  {
    question: 'Is the interest saving from paying extra certain?',
    answer: `On a simple-interest loan, extra principal lowers the balance, so later interest is smaller. In this example, ${formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra saves ${formatCurrency(EXTRA_200_INTEREST_SAVED, 2)} of interest and pays the loan off in ${EXTRA_200_MONTHS} months instead of ${REGULAR_MONTHS}. That interest saving is certain if the extra amounts go to principal. An investment return is not guaranteed, and it can be negative. Investor.gov says there are no guarantees of profits in stocks.`,
  },
  {
    question: 'Are the rates and returns in this example figures I will get?',
    answer: `No. The ${formatExampleRate(EXAMPLE_RATE)} car loan rate, the ${formatExampleRate(EXAMPLE_RATE_HIGH)} variant rate, the ${formatExampleRate(EXAMPLE_INVEST_RETURN)} example return, and the ${formatExampleRate(EXAMPLE_INVEST_RETURN_LOW)} variant return are examples chosen for this illustration. None is a current market rate, an offer, or a promise of investment results. Replace every figure with the numbers on the loan statement and a return you want to test.`,
  },
  {
    question: 'What should I check on the car loan before sending extra money?',
    answer:
      'Check the contract for a prepayment penalty. The CFPB says the contract and state law decide whether you can pay the loan off early, and some states prohibit prepayment penalties for certain loans. Most auto loans use simple interest, based on the outstanding balance. With precomputed interest, extra payments do not reduce principal or interest owed the same way, though some unearned interest may be refunded. Payments generally go to fees first, then interest, then principal. Ask the servicer to apply extra amounts to principal, and check the statement. Money put into a car loan cannot easily be taken back out, so keep emergency savings before sending extra cash to the loan. The CFPB describes an emergency fund as cash set aside for unplanned expenses.',
  },
];
