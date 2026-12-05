import { calcHref } from '@/lib/guides/calcHref';
import { calculateAmortization, type AmortizationRow } from '@/lib/calculators/amortization';
import { calculateDTI } from '@/lib/calculators/dti';
import { formatCurrency } from '@/lib/format';
import { DEFAULT_RATES, RATES_AS_OF_LABEL } from '@/lib/rates/defaultRates';

/** Page slug. Also the Clozable utm_content value. */
export const MORTGAGE_INTEREST_GUIDE_SLUG =
  'why-is-most-of-my-mortgage-payment-going-to-interest';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO = '2026-12-05';
export const MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL = 'December 5, 2026';

export const MORTGAGE_INTEREST_GUIDE_TITLE =
  'Why Is Most of My Mortgage Payment Going to Interest?';

export const MORTGAGE_INTEREST_GUIDE_DESCRIPTION =
  'On one labeled loan, see why early payments are mostly interest, when principal passes interest, and whether that payment fits example income and monthly debts.';

/**
 * Labeled example. The loan amount and term match the amortization calculator
 * defaults. The rate is the calculator default (thirtyYearFixed). Do not
 * substitute a different rate, and do not edit that default from this guide.
 */
export const EXAMPLE_LOAN_AMOUNT = 360_000;
export const EXAMPLE_RATE = DEFAULT_RATES.thirtyYearFixed;
export const EXAMPLE_TERM_YEARS = 30;
export const EXAMPLE_EXTRA_MONTHLY = 0;
export const EXAMPLE_HOME_PRICE = 450_000;
export const EXAMPLE_DOWN_PAYMENT = EXAMPLE_HOME_PRICE - EXAMPLE_LOAN_AMOUNT;
export const EXAMPLE_DOWN_PERCENT = 20;
export const EXAMPLE_TAX_RATE = 1.2;
export const EXAMPLE_INSURANCE_ANNUAL = 1_800;
export const EXAMPLE_ANNUAL_INCOME = 132_000;
export const EXAMPLE_MONTHLY_INCOME = EXAMPLE_ANNUAL_INCOME / 12;
export const EXAMPLE_OTHER_DEBTS = 400;

/** CFPB home loan toolkit housing rule of thumb, used as a planning line. */
export const HOUSING_SHARE_LINE = 28;
/** Fannie Mae manual total-DTI maximum before the higher matrix band. */
export const TOTAL_DEBT_SHARE_LINE = 36;

export const EXAMPLE_RATE_AS_OF_LABEL = RATES_AS_OF_LABEL;

export interface PaymentSplit {
  month: number;
  year: number;
  monthOfYear: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
  interestShare: number;
  principalShare: number;
}

export interface YearSplit {
  year: number;
  totalPayment: number;
  totalPrincipal: number;
  totalInterest: number;
  endingBalance: number;
  interestShare: number;
  principalShare: number;
}

export interface LabeledPayment {
  id: string;
  label: string;
  split: PaymentSplit;
}

function snapshotPayment(row: AmortizationRow): PaymentSplit {
  return {
    month: row.month,
    year: Math.ceil(row.month / 12),
    monthOfYear: ((row.month - 1) % 12) + 1,
    payment: row.payment,
    principal: row.principal,
    interest: row.interest,
    balance: row.balance,
    interestShare: (row.interest / row.payment) * 100,
    principalShare: (row.principal / row.payment) * 100,
  };
}

const scheduleResult = calculateAmortization({
  loanAmount: EXAMPLE_LOAN_AMOUNT,
  interestRate: EXAMPLE_RATE,
  loanTerm: EXAMPLE_TERM_YEARS,
  extraMonthlyPayment: EXAMPLE_EXTRA_MONTHLY,
});

const schedule = scheduleResult.amortizationSchedule.schedule;
const yearly = scheduleResult.amortizationSchedule.yearlySummary;

function paymentAt(month: number): PaymentSplit {
  const row = schedule[month - 1];
  if (!row || row.month !== month) {
    throw new Error(`Amortization schedule is missing payment ${month}`);
  }
  return snapshotPayment(row);
}

function yearAt(year: number): YearSplit {
  const row = yearly[year - 1];
  if (!row || row.year !== year) {
    throw new Error(`Amortization schedule is missing year ${year}`);
  }
  const total = row.totalPrincipal + row.totalInterest;
  return {
    year: row.year,
    totalPayment: row.totalPayment,
    totalPrincipal: row.totalPrincipal,
    totalInterest: row.totalInterest,
    endingBalance: row.endingBalance,
    interestShare: (row.totalInterest / total) * 100,
    principalShare: (row.totalPrincipal / total) * 100,
  };
}

const crossoverIndex = schedule.findIndex((row) => row.principal > row.interest);
if (crossoverIndex <= 0) {
  throw new Error('Example schedule has no month where principal passes interest');
}

export const EXAMPLE_MONTHLY_PI = scheduleResult.details.monthlyPayment as number;
export const EXAMPLE_TOTAL_INTEREST = scheduleResult.details.totalInterest as number;
export const EXAMPLE_PAYMENT_COUNT = scheduleResult.details.numberOfPayments as number;

export const FIRST_PAYMENT = paymentAt(1);
export const YEAR_5_PAYMENT = paymentAt(5 * 12);
export const YEAR_10_PAYMENT = paymentAt(10 * 12);
export const CROSSOVER_PAYMENT = snapshotPayment(schedule[crossoverIndex]);
export const PAYMENT_BEFORE_CROSSOVER = snapshotPayment(schedule[crossoverIndex - 1]);

export const YEAR_5 = yearAt(5);
export const YEAR_10 = yearAt(10);

export const INTEREST_IS_LARGER_BEFORE_CROSSOVER = schedule
  .slice(0, crossoverIndex)
  .every((row) => row.interest > row.principal);

export const PRINCIPAL_STAYS_LARGER_AFTER_CROSSOVER = schedule
  .slice(crossoverIndex)
  .every((row) => row.principal > row.interest);

export const EXAMPLE_PAYMENTS: LabeledPayment[] = [
  { id: 'first', label: 'Payment 1', split: FIRST_PAYMENT },
  { id: 'year5', label: 'Payment 60, end of year 5', split: YEAR_5_PAYMENT },
  { id: 'year10', label: 'Payment 120, end of year 10', split: YEAR_10_PAYMENT },
  {
    id: 'before',
    label: `Payment ${PAYMENT_BEFORE_CROSSOVER.month}, the month before`,
    split: PAYMENT_BEFORE_CROSSOVER,
  },
  {
    id: 'crossover',
    label: `Payment ${CROSSOVER_PAYMENT.month}, principal passes interest`,
    split: CROSSOVER_PAYMENT,
  },
];

export const EXAMPLE_YEARS: YearSplit[] = [YEAR_5, YEAR_10];

export const EXAMPLE_MONTHLY_TAX = (EXAMPLE_HOME_PRICE * EXAMPLE_TAX_RATE) / 100 / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_ANNUAL_TAX = (EXAMPLE_HOME_PRICE * EXAMPLE_TAX_RATE) / 100;

/** Every DTI field is set so the calculator defaults cannot leak into the example. */
export const EXAMPLE_DTI_INPUTS = {
  monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
  mortgagePayment: EXAMPLE_MONTHLY_PI,
  propertyTax: EXAMPLE_ANNUAL_TAX,
  homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
  hoaFees: 0,
  carPayments: 0,
  studentLoans: 0,
  creditCardMinimums: 0,
  personalLoans: 0,
  childSupport: 0,
  otherDebts: EXAMPLE_OTHER_DEBTS,
} as const;

const dtiResult = calculateDTI({ ...EXAMPLE_DTI_INPUTS });

export const EXAMPLE_MONTHLY_HOUSING = dtiResult.details.housingCosts as number;
export const EXAMPLE_HOUSING_SHARE = dtiResult.details.frontEndDTI as number;
export const EXAMPLE_TOTAL_DEBT_SHARE = dtiResult.details.backEndDTI as number;
export const EXAMPLE_PI_SHARE =
  Math.round((EXAMPLE_MONTHLY_PI / EXAMPLE_MONTHLY_INCOME) * 1000) / 10;

export const FITS_HOUSING_LINE = EXAMPLE_HOUSING_SHARE <= HOUSING_SHARE_LINE;
export const FITS_TOTAL_DEBT_LINE = EXAMPLE_TOTAL_DEBT_SHARE <= TOTAL_DEBT_SHARE_LINE;
/** True only when both planning lines are met. A false result is not a payment to take. */
export const FITS_BUDGET = FITS_HOUSING_LINE && FITS_TOTAL_DEBT_LINE;

export const EXAMPLE_AMORTIZATION_HREF = calcHref('amortization', {
  loanAmount: EXAMPLE_LOAN_AMOUNT,
  interestRate: EXAMPLE_RATE,
  loanTerm: EXAMPLE_TERM_YEARS,
  extraMonthlyPayment: EXAMPLE_EXTRA_MONTHLY,
});

export const EXAMPLE_DTI_HREF = calcHref('dti', { ...EXAMPLE_DTI_INPUTS });

export function formatShare(value: number): string {
  return `${value.toFixed(1)}%`;
}

export const MORTGAGE_INTEREST_GUIDE_SOURCES = [
  {
    id: 'cfpbPaydown',
    label: 'Consumer Financial Protection Bureau, how paying down a mortgage works',
    href: 'https://www.consumerfinance.gov/ask-cfpb/how-does-paying-down-a-mortgage-work-en-1943/',
  },
  {
    id: 'cfpbPaymentParts',
    label:
      'Consumer Financial Protection Bureau, principal and interest versus the total monthly payment',
    href: 'https://www.consumerfinance.gov/ask-cfpb/on-a-mortgage-whats-the-difference-between-my-principal-and-interest-payment-and-my-total-monthly-payment-en-1941/',
  },
  {
    id: 'cfpbDti',
    label: 'Consumer Financial Protection Bureau, what is a debt-to-income ratio?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-why-is-the-43-debt-to-income-ratio-important-en-1791/',
  },
  {
    id: 'cfpbToolkit',
    label: 'Consumer Financial Protection Bureau, Your home loan toolkit',
    href: 'https://files.consumerfinance.gov/f/documents/cfpb_your-home-loan-toolkit_print.pdf',
  },
  {
    id: 'cfpbPmi',
    label: 'Consumer Financial Protection Bureau, what is private mortgage insurance?',
    href: 'https://www.consumerfinance.gov/ask-cfpb/what-is-private-mortgage-insurance-en-122/',
  },
  {
    id: 'fannieDti',
    label: 'Fannie Mae Selling Guide B3-6-02, debt-to-income ratios',
    href: 'https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios',
  },
  {
    id: 'freddiePmms',
    label: 'Freddie Mac Primary Mortgage Market Survey (example rate context)',
    href: 'https://www.freddiemac.com/pmms',
  },
] as const;

export type MortgageInterestGuideSourceId =
  (typeof MORTGAGE_INTEREST_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: MortgageInterestGuideSourceId): string {
  const source = MORTGAGE_INTEREST_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

const budgetFitSentence = FITS_BUDGET
  ? `The full example housing payment is ${formatCurrency(EXAMPLE_MONTHLY_HOUSING)} a month, which is ${formatShare(EXAMPLE_HOUSING_SHARE)} of that income. With the other debts it is ${formatShare(EXAMPLE_TOTAL_DEBT_SHARE)}. Both shares are inside the ${HOUSING_SHARE_LINE}% and ${TOTAL_DEBT_SHARE_LINE}% planning lines, so this page treats the schedule as a payment the example household can carry.`
  : `The full example housing payment is ${formatCurrency(EXAMPLE_MONTHLY_HOUSING)} a month, which is ${formatShare(EXAMPLE_HOUSING_SHARE)} of that income. With the other debts it is ${formatShare(EXAMPLE_TOTAL_DEBT_SHARE)}. At least one share is over the ${HOUSING_SHARE_LINE}% or ${TOTAL_DEBT_SHARE_LINE}% planning line, so this page does not treat the schedule as a payment to take.`;

export const mortgageInterestGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'Why is most of my mortgage payment going to interest at the start?',
    answer:
      `Interest is charged on the balance you still owe, and that balance is largest at the start. The CFPB explains that most of an early payment is applied to the interest, and the rest is applied to principal. In Dett's labeled example, a ${formatCurrency(EXAMPLE_LOAN_AMOUNT)} loan at ${EXAMPLE_RATE}% for ${EXAMPLE_TERM_YEARS} years has a principal-and-interest payment of ${formatCurrency(EXAMPLE_MONTHLY_PI)}. Payment 1 sends ${formatCurrency(FIRST_PAYMENT.interest)} to interest and ${formatCurrency(FIRST_PAYMENT.principal)} to principal. That rate is the calculator default, an illustration from the Freddie Mac PMMS for the ${RATES_AS_OF_LABEL}, not a rate you will be offered.`,
  },
  {
    question: 'When does principal become larger than interest?',
    answer:
      `In this example, payment ${PAYMENT_BEFORE_CROSSOVER.month} still sends more to interest (${formatCurrency(PAYMENT_BEFORE_CROSSOVER.interest)}) than to principal (${formatCurrency(PAYMENT_BEFORE_CROSSOVER.principal)}). Payment ${CROSSOVER_PAYMENT.month} is the first month principal is larger: ${formatCurrency(CROSSOVER_PAYMENT.principal)} to principal and ${formatCurrency(CROSSOVER_PAYMENT.interest)} to interest. That is payment ${CROSSOVER_PAYMENT.monthOfYear} of year ${CROSSOVER_PAYMENT.year}. At the end of year 5 and year 10, interest is still the larger part of the payment. A different rate, term, or extra payment moves that month.`,
  },
  {
    question: 'Does the monthly payment rise once more of it goes to principal?',
    answer:
      `On this fixed-rate example, with no extra principal, the principal-and-interest payment stays ${formatCurrency(EXAMPLE_MONTHLY_PI)} for all ${EXAMPLE_PAYMENT_COUNT} payments. The CFPB says that on a typical fixed-rate loan the combined principal and interest payment does not change, while the split between them does. Taxes and insurance can still change the total you send.`,
  },
  {
    question: 'Does this example payment fit the household budget?',
    answer:
      `The example household earns ${formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year (${formatCurrency(EXAMPLE_MONTHLY_INCOME)} a month before taxes) and has ${formatCurrency(EXAMPLE_OTHER_DEBTS)} of other monthly debts. ${budgetFitSentence} Principal and interest alone is ${formatShare(EXAMPLE_PI_SHARE)} of income, which is a smaller share than the full housing figure. A share under a planning line is not a decision on a loan.`,
  },
  {
    question: 'Should I pay extra so principal catches up sooner?',
    answer:
      'Only when the higher amount still fits your income and your other monthly debts. This page does not rank extra payments, a biweekly plan, or a 15-year term. Those comparisons are on the linked pages. A higher payment is not useful if the household cannot carry it.',
  },
  {
    question: 'If my total debt share is under 36%, does that decide the loan?',
    answer:
      'No. Debt-to-income is one way to measure whether the payments fit the income, and the CFPB notes that different products use different limits. Fannie Mae\'s manual maximum is 36% of stable monthly income, with room up to 45% when the credit score and reserve requirements in the Eligibility Matrix are met, and Desktop Underwriter allows up to 50%. A share under a planning line in this example is not a decision on a loan.',
  },
];
