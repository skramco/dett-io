import { calcHref } from '@/lib/guides/calcHref';
import { calculateCashOutRefi } from '@/lib/calculators/cashOutRefi';
import {
  ltvPercent,
  monthlyPayment,
  remainingBalance,
  totalInterestOverTerm,
} from '@/lib/calculators/mortgageMath';
import type { CashOutRefinanceInputs } from '@/lib/calculators/types';
import { formatCurrency } from '@/lib/format';

/** Page slug. Also the Clozable utm_content value. */
export const HELOC_VS_CASH_OUT_GUIDE_SLUG = 'heloc-vs-cash-out-refinance';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO = '2026-12-15';
export const HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL = 'December 15, 2026';

export const HELOC_VS_CASH_OUT_GUIDE_TITLE =
  'HELOC vs Cash-Out Refinance: Which Fits When You Want to Keep Your Low Mortgage Rate?';

export const HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION =
  'One labeled household with a 3.25% mortgage compares a cash-out refinance with a fixed home equity loan for $40,000 of card debt, including monthly payments, total paid, and whether each payment fits example income and monthly debts.';

/**
 * Total-debt planning line used on the recent guides. A share at or under this
 * line is the budget check for this example. It is not a decision on a loan.
 */
export const TOTAL_DEBT_SHARE_LINE = 36;

/** Labeled example household. Every rate below is an example rate. */
export const EXAMPLE_MONTHLY_INCOME = 9_000;
export const EXAMPLE_ANNUAL_INCOME = EXAMPLE_MONTHLY_INCOME * 12;
export const EXAMPLE_HOME_VALUE = 500_000;
export const EXAMPLE_CURRENT_BALANCE = 300_000;
export const EXAMPLE_CURRENT_RATE = 3.25;
export const EXAMPLE_YEARS_REMAINING = 25;
export const EXAMPLE_CURRENT_TERM_MONTHS = EXAMPLE_YEARS_REMAINING * 12;
export const EXAMPLE_TAX_RATE = 1.2;
export const EXAMPLE_PROPERTY_TAX_ANNUAL = (EXAMPLE_HOME_VALUE * EXAMPLE_TAX_RATE) / 100;
export const EXAMPLE_INSURANCE_ANNUAL = 1_800;
export const EXAMPLE_MONTHLY_TAX = EXAMPLE_PROPERTY_TAX_ANNUAL / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_MONTHLY_HOUSING_EXTRAS = EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE;
export const EXAMPLE_CAR_PAYMENT = 450;
export const EXAMPLE_STUDENT_LOAN = 150;
export const EXAMPLE_OTHER_INSTALLMENTS = EXAMPLE_CAR_PAYMENT + EXAMPLE_STUDENT_LOAN;
export const EXAMPLE_CARD_BALANCE = 40_000;
export const EXAMPLE_CARD_MINIMUMS = 900;
export const EXAMPLE_CASH_OUT = 40_000;
export const EXAMPLE_NEW_RATE = 6.75;
export const EXAMPLE_NEW_TERM = 30;
export const EXAMPLE_NEW_TERM_MONTHS = EXAMPLE_NEW_TERM * 12;
export const EXAMPLE_CLOSING_COSTS = 6_000;
export const EXAMPLE_ALT_RATE = 8;
export const EXAMPLE_ALT_TERM_MONTHS = 120;
export const EXAMPLE_ALT_TERM_YEARS = EXAMPLE_ALT_TERM_MONTHS / 12;
export const EXAMPLE_STRESS_RATE = 10;
export const EXAMPLE_HORIZON_YEARS = 10;
export const EXAMPLE_HORIZON_MONTHS = EXAMPLE_HORIZON_YEARS * 12;

/**
 * Keys useUrlInputs reads, in the cash-out page's state order. newRate is
 * included so a live market-rate default cannot replace the example rate.
 */
export const EXAMPLE_INPUTS: CashOutRefinanceInputs = {
  currentBalance: EXAMPLE_CURRENT_BALANCE,
  currentRate: EXAMPLE_CURRENT_RATE,
  yearsRemaining: EXAMPLE_YEARS_REMAINING,
  homeValue: EXAMPLE_HOME_VALUE,
  cashOutAmount: EXAMPLE_CASH_OUT,
  newRate: EXAMPLE_NEW_RATE,
  newTerm: EXAMPLE_NEW_TERM,
  closingCosts: EXAMPLE_CLOSING_COSTS,
  alternativeRate: EXAMPLE_ALT_RATE,
};

export const EXAMPLE_INPUT_KEYS = Object.keys(EXAMPLE_INPUTS);

export const EXAMPLE_CASH_OUT_HREF = calcHref('cash-out-refi', { ...EXAMPLE_INPUTS });

const roundedMortgagePayment = (payment: number) => Math.round(payment);

export const CURRENT_PAYMENT = monthlyPayment(
  EXAMPLE_CURRENT_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS
);
export const CASH_OUT_LOAN_AMOUNT =
  EXAMPLE_CURRENT_BALANCE + EXAMPLE_CASH_OUT + EXAMPLE_CLOSING_COSTS;
export const CASH_OUT_PAYMENT = monthlyPayment(
  CASH_OUT_LOAN_AMOUNT,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM_MONTHS
);
export const EQUITY_LOAN_PAYMENT = monthlyPayment(
  EXAMPLE_CASH_OUT,
  EXAMPLE_ALT_RATE,
  EXAMPLE_ALT_TERM_MONTHS
);
export const COMBINED_PAYMENT = CURRENT_PAYMENT + EQUITY_LOAN_PAYMENT;
export const STRESS_PAYMENT = monthlyPayment(
  EXAMPLE_CASH_OUT,
  EXAMPLE_STRESS_RATE,
  EXAMPLE_ALT_TERM_MONTHS
);

/** Whole-dollar payments, matching calculateCashOutRefi and the DTI links. */
export const CURRENT_PAYMENT_ROUNDED = roundedMortgagePayment(CURRENT_PAYMENT);
export const CASH_OUT_PAYMENT_ROUNDED = roundedMortgagePayment(CASH_OUT_PAYMENT);
export const EQUITY_LOAN_PAYMENT_ROUNDED = roundedMortgagePayment(EQUITY_LOAN_PAYMENT);
export const COMBINED_PAYMENT_ROUNDED = roundedMortgagePayment(COMBINED_PAYMENT);

export const CASH_OUT_VS_CURRENT = CASH_OUT_PAYMENT - CURRENT_PAYMENT;
export const CASH_OUT_VS_COMBINED = CASH_OUT_PAYMENT - COMBINED_PAYMENT;
export const EQUITY_VS_CARD_MINIMUMS = EXAMPLE_CARD_MINIMUMS - EQUITY_LOAN_PAYMENT;

export const CURRENT_TOTAL_PAID = CURRENT_PAYMENT * EXAMPLE_CURRENT_TERM_MONTHS;
export const CASH_OUT_TOTAL_PAID = CASH_OUT_PAYMENT * EXAMPLE_NEW_TERM_MONTHS;
export const EQUITY_LOAN_TOTAL_PAID = EQUITY_LOAN_PAYMENT * EXAMPLE_ALT_TERM_MONTHS;
export const KEEP_PLUS_EQUITY_TOTAL_PAID = CURRENT_TOTAL_PAID + EQUITY_LOAN_TOTAL_PAID;
export const KEEP_PLUS_EQUITY_SAVINGS = CASH_OUT_TOTAL_PAID - KEEP_PLUS_EQUITY_TOTAL_PAID;

export const CURRENT_TOTAL_INTEREST = totalInterestOverTerm(
  EXAMPLE_CURRENT_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS
);
export const CASH_OUT_TOTAL_INTEREST = totalInterestOverTerm(
  CASH_OUT_LOAN_AMOUNT,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM_MONTHS
);
export const KEEP_PLUS_EQUITY_TOTAL_INTEREST =
  KEEP_PLUS_EQUITY_TOTAL_PAID - EXAMPLE_CURRENT_BALANCE - EXAMPLE_CASH_OUT;

export const CURRENT_BALANCE_AFTER_10_YEARS = remainingBalance(
  EXAMPLE_CURRENT_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS,
  EXAMPLE_HORIZON_MONTHS
);
export const CASH_OUT_BALANCE_AFTER_10_YEARS = remainingBalance(
  CASH_OUT_LOAN_AMOUNT,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM_MONTHS,
  EXAMPLE_HORIZON_MONTHS
);
export const EQUITY_BALANCE_AFTER_10_YEARS = remainingBalance(
  EXAMPLE_CASH_OUT,
  EXAMPLE_ALT_RATE,
  EXAMPLE_ALT_TERM_MONTHS,
  EXAMPLE_HORIZON_MONTHS
);

export const CURRENT_LTV = ltvPercent(EXAMPLE_CURRENT_BALANCE, EXAMPLE_HOME_VALUE);
export const CASH_OUT_LTV = ltvPercent(CASH_OUT_LOAN_AMOUNT, EXAMPLE_HOME_VALUE);
export const EQUITY_LTV = ltvPercent(
  EXAMPLE_CURRENT_BALANCE + EXAMPLE_CASH_OUT,
  EXAMPLE_HOME_VALUE
);

/** Same engine the calculator page runs, so the guide and the page agree. */
export const CASH_OUT_RESULT = calculateCashOutRefi(EXAMPLE_INPUTS);

export const CALCULATOR_CURRENT_PAYMENT = CASH_OUT_RESULT.details.currentPayment as number;
export const CALCULATOR_CASH_OUT_PAYMENT = CASH_OUT_RESULT.details.newPayment as number;
export const CALCULATOR_NEW_LTV = CASH_OUT_RESULT.details.newLTV as number;
export const CALCULATOR_INTEREST_INCREASE = CASH_OUT_RESULT.details.totalInterestIncrease as number;
export const CALCULATOR_BLENDED_RATE = CASH_OUT_RESULT.details.blendedKeepRate as number;
export const CALCULATOR_IMPLIED_CASH_COST = CASH_OUT_RESULT.details.impliedCashCostIrr as number;
export const CALCULATOR_NEW_LOAN_AMOUNT = CASH_OUT_RESULT.details.newLoanAmount as number;

const chart = CASH_OUT_RESULT.chartData as Array<{
  scenario: string;
  payment: number;
  totalInterest: number;
}>;

export const CALCULATOR_CURRENT_INTEREST = chart[0]?.totalInterest ?? 0;
export const CALCULATOR_CASH_OUT_INTEREST = chart[1]?.totalInterest ?? 0;
export const CALCULATOR_KEEP_PLUS_EQUITY_PAYMENT = chart[2]?.payment ?? 0;
export const CALCULATOR_KEEP_PLUS_EQUITY_INTEREST = chart[2]?.totalInterest ?? 0;

export const DTI_TODAY_HREF = calcHref('dti', {
  monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
  mortgagePayment: CURRENT_PAYMENT_ROUNDED,
  propertyTax: EXAMPLE_PROPERTY_TAX_ANNUAL,
  homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
  hoaFees: 0,
  carPayments: EXAMPLE_CAR_PAYMENT,
  studentLoans: EXAMPLE_STUDENT_LOAN,
  creditCardMinimums: EXAMPLE_CARD_MINIMUMS,
});

export const DTI_CASH_OUT_HREF = calcHref('dti', {
  monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
  mortgagePayment: CASH_OUT_PAYMENT_ROUNDED,
  propertyTax: EXAMPLE_PROPERTY_TAX_ANNUAL,
  homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
  hoaFees: 0,
  carPayments: EXAMPLE_CAR_PAYMENT,
  studentLoans: EXAMPLE_STUDENT_LOAN,
  creditCardMinimums: 0,
});

export const DTI_EQUITY_HREF = calcHref('dti', {
  monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
  mortgagePayment: CURRENT_PAYMENT_ROUNDED,
  propertyTax: EXAMPLE_PROPERTY_TAX_ANNUAL,
  homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
  hoaFees: 0,
  carPayments: EXAMPLE_CAR_PAYMENT,
  studentLoans: EXAMPLE_STUDENT_LOAN,
  creditCardMinimums: 0,
  personalLoans: EQUITY_LOAN_PAYMENT_ROUNDED,
});

function roundShare(amount: number, income: number): number {
  return Math.round((amount / income) * 1000) / 10;
}

export interface BudgetStage {
  id: 'today' | 'cashOut' | 'equityLoan' | 'stress';
  label: string;
  principalAndInterest: number;
  housing: number;
  otherDebts: number;
  totalDebts: number;
  share: number;
  housingShare: number;
  left: number;
  /** True when total debts are at or under the 36% planning line. */
  fitsPlanningLine: boolean;
}

function budgetStage(
  id: BudgetStage['id'],
  label: string,
  principalAndInterest: number,
  otherDebts: number
): BudgetStage {
  const housing = principalAndInterest + EXAMPLE_MONTHLY_HOUSING_EXTRAS;
  const totalDebts = housing + otherDebts;
  const share = roundShare(totalDebts, EXAMPLE_MONTHLY_INCOME);
  return {
    id,
    label,
    principalAndInterest,
    housing,
    otherDebts,
    totalDebts,
    share,
    housingShare: roundShare(housing, EXAMPLE_MONTHLY_INCOME),
    left: EXAMPLE_MONTHLY_INCOME - totalDebts,
    fitsPlanningLine: share <= TOTAL_DEBT_SHARE_LINE,
  };
}

export const TODAY_BUDGET = budgetStage(
  'today',
  'Today, paying card minimums',
  CURRENT_PAYMENT,
  EXAMPLE_OTHER_INSTALLMENTS + EXAMPLE_CARD_MINIMUMS
);
export const CASH_OUT_BUDGET = budgetStage(
  'cashOut',
  'After a cash-out refinance pays off the cards',
  CASH_OUT_PAYMENT,
  EXAMPLE_OTHER_INSTALLMENTS
);
export const EQUITY_BUDGET = budgetStage(
  'equityLoan',
  'After a home equity loan pays off the cards',
  CURRENT_PAYMENT,
  EXAMPLE_OTHER_INSTALLMENTS + EQUITY_LOAN_PAYMENT
);
export const STRESS_BUDGET = budgetStage(
  'stress',
  'Home equity loan at a higher example rate',
  CURRENT_PAYMENT,
  EXAMPLE_OTHER_INSTALLMENTS + STRESS_PAYMENT
);

export const BUDGET_STAGES = [TODAY_BUDGET, CASH_OUT_BUDGET, EQUITY_BUDGET] as const;

export interface ComparisonRow {
  id: 'current' | 'cashOut' | 'equityLoan';
  label: string;
  monthlyPayment: number;
  totalPaid: number;
  balanceAfter10Years: number;
  yearsLeftAfter10: number;
  secondLoanPaidOff: boolean;
  ltv: number;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    id: 'current',
    label: 'Current mortgage',
    monthlyPayment: CURRENT_PAYMENT,
    totalPaid: CURRENT_TOTAL_PAID,
    balanceAfter10Years: CURRENT_BALANCE_AFTER_10_YEARS,
    yearsLeftAfter10: EXAMPLE_YEARS_REMAINING - EXAMPLE_HORIZON_YEARS,
    secondLoanPaidOff: false,
    ltv: CURRENT_LTV,
  },
  {
    id: 'cashOut',
    label: 'Cash-out refinance',
    monthlyPayment: CASH_OUT_PAYMENT,
    totalPaid: CASH_OUT_TOTAL_PAID,
    balanceAfter10Years: CASH_OUT_BALANCE_AFTER_10_YEARS,
    yearsLeftAfter10: EXAMPLE_NEW_TERM - EXAMPLE_HORIZON_YEARS,
    secondLoanPaidOff: false,
    ltv: CASH_OUT_LTV,
  },
  {
    id: 'equityLoan',
    label: 'Keep mortgage + home equity loan',
    monthlyPayment: COMBINED_PAYMENT,
    totalPaid: KEEP_PLUS_EQUITY_TOTAL_PAID,
    balanceAfter10Years: CURRENT_BALANCE_AFTER_10_YEARS,
    yearsLeftAfter10: EXAMPLE_YEARS_REMAINING - EXAMPLE_HORIZON_YEARS,
    secondLoanPaidOff: EQUITY_BALANCE_AFTER_10_YEARS === 0,
    ltv: EQUITY_LTV,
  },
];

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatExampleRate(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function formatLtv(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded.toFixed(0)}%` : `${rounded.toFixed(1)}%`;
}

export const HELOC_VS_CASH_OUT_GUIDE_SOURCES = [
  {
    id: 'cfpbHeloc',
    label: 'Consumer Financial Protection Bureau, What is a home equity line of credit (HELOC)?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-home-equity-line-of-credit-heloc-en-107/',
  },
  {
    id: 'cfpbBooklet',
    label: 'Consumer Financial Protection Bureau, Home Equity Lines of Credit (HELOC) booklet',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_heloc-booklet-web.pdf_202610.pdf',
  },
  {
    id: 'fedRefi',
    label: "Federal Reserve, A Consumer's Guide to Mortgage Refinancings",
    href: 'https://www.federalreserve.gov/pubs/refinancings/',
  },
  {
    id: 'fannieRefi',
    label: 'Fannie Mae, Should You Refinance Your Mortgage?',
    href: 'https://yourhome.fanniemae.com/own/mortgage-refinance',
  },
] as const;

export type HelocVsCashOutSourceId = (typeof HELOC_VS_CASH_OUT_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: HelocVsCashOutSourceId): string {
  const source = HELOC_VS_CASH_OUT_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

export const helocVsCashOutGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'Does the cash-out refinance fit this example household?',
    answer: `In this labeled example, no. Today, with the card minimums, total monthly debts are ${formatCurrency(TODAY_BUDGET.totalDebts)}, ${formatShare(TODAY_BUDGET.share)} of the ${formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income. After the cash-out refinance pays off the cards, total monthly debts are ${formatCurrency(CASH_OUT_BUDGET.totalDebts)}, ${formatShare(CASH_OUT_BUDGET.share)} of income, still above the ${TOTAL_DEBT_SHARE_LINE}% planning line. Housing alone rises from ${formatShare(TODAY_BUDGET.housingShare)} to ${formatShare(CASH_OUT_BUDGET.housingShare)} of gross income. After the home equity loan pays off the cards, total monthly debts are ${formatCurrency(EQUITY_BUDGET.totalDebts)}, ${formatShare(EQUITY_BUDGET.share)} of income, just under that line. In this example the home equity loan is the option whose payment fits the planning line, and the cash-out refinance is not. A household with a different income, rate, or debt load can get a different result. These figures are a readiness check for this example, not a decision on a loan.`,
  },
  {
    question: 'Is the separate-loan payment a HELOC quote?',
    answer: `No. The cash-out calculator models the alternative as a fixed ${EXAMPLE_ALT_TERM_YEARS}-year, fully amortizing loan at the ${formatExampleRate(EXAMPLE_ALT_RATE)} example rate. In this example that payment is ${formatCurrency(EQUITY_LOAN_PAYMENT)} a month. That schedule matches a fixed-rate home equity loan, which is a second mortgage. A HELOC is usually variable. The CFPB says a HELOC usually has a variable rate, so payments may change from month to month, payments are often higher once the repayment period starts, and some plans require the full balance when repayment begins. Do not read ${formatCurrency(EQUITY_LOAN_PAYMENT)} as a HELOC quote.`,
  },
  {
    question: 'Why does a low current rate change the comparison?',
    answer: `A cash-out refinance replaces the whole mortgage. In this example it reprices the ${formatCurrency(EXAMPLE_CURRENT_BALANCE)} balance, the ${formatCurrency(EXAMPLE_CASH_OUT)} of cash, and the ${formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs, ${formatCurrency(CASH_OUT_LOAN_AMOUNT)} in all, at the ${formatExampleRate(EXAMPLE_NEW_RATE)} example rate. Keeping the mortgage and borrowing only the new ${formatCurrency(EXAMPLE_CASH_OUT)} prices that new amount at the ${formatExampleRate(EXAMPLE_ALT_RATE)} example rate and leaves the ${formatExampleRate(EXAMPLE_CURRENT_RATE)} mortgage in place. The calculator's blended note rate on those two balances is ${formatExampleRate(CALCULATOR_BLENDED_RATE)}, against ${formatExampleRate(EXAMPLE_NEW_RATE)} on the refinance. The calculator also reports an implied annual cost of the cash through the refinance of about ${formatExampleRate(CALCULATOR_IMPLIED_CASH_COST)}. That figure is the calculator's educational estimate, not an APR.`,
  },
  {
    question: 'What if the separate loan rate is higher than this example?',
    answer: `A HELOC usually has a variable rate, so the payment can move, and repayment terms differ by plan. If the separate loan's rate were ${formatExampleRate(EXAMPLE_STRESS_RATE)} instead of ${formatExampleRate(EXAMPLE_ALT_RATE)}, the ${EXAMPLE_ALT_TERM_YEARS}-year payment would be ${formatCurrency(STRESS_PAYMENT, 2)}. Total monthly debts would be ${formatCurrency(STRESS_BUDGET.totalDebts, 2)}, or ${formatShare(STRESS_BUDGET.share)} of this example income, on the ${TOTAL_DEBT_SHARE_LINE}% planning line. A higher rate can move that share over the line. This ${formatExampleRate(EXAMPLE_STRESS_RATE)} figure is an example, not a forecast.`,
  },
  {
    question: 'Are the rates in this example a rate I will be offered?',
    answer: `No. The ${formatExampleRate(EXAMPLE_CURRENT_RATE)} mortgage rate, the ${formatExampleRate(EXAMPLE_NEW_RATE)} refinance rate, the ${formatExampleRate(EXAMPLE_ALT_RATE)} home equity loan rate, and the ${formatExampleRate(EXAMPLE_STRESS_RATE)} stress rate are example rates chosen for this illustration. None is a current market rate or an offer. Replace every rate with the figures on a written estimate.`,
  },
  {
    question: 'What risk do the cash-out refinance and the home equity loan share?',
    answer:
      'Both use the home as collateral. The CFPB says that if you cannot keep up with the payments, you could lose the home. The Federal Reserve refinancing guide says many financial advisers caution against cash-out refinancing to pay down unsecured debt such as credit cards. Paying off cards with either option turns unsecured card debt into debt secured by the home. If the cards are run back up, the household can end up with the new home-secured payment and new card debt at the same time.',
  },
];
