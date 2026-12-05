import { calcHref } from '@/lib/guides/calcHref';
import { calculateInterestSensitivity } from '@/lib/calculators/interestSensitivity';
import { backEndDtiPercent, frontEndDtiPercent, monthlyPayment } from '@/lib/calculators/mortgageMath';
import { formatCurrency } from '@/lib/format';
import { DEFAULT_RATES, RATES_AS_OF_LABEL } from '@/lib/rates/defaultRates';

/** Page slug. Also the Clozable utm_content value. */
export const RATE_SENSITIVITY_GUIDE_SLUG =
  'how-much-does-a-higher-rate-change-my-mortgage-payment';

/** Visible "Last reviewed" date and Article dateModified. Not a future date. */
export const RATE_SENSITIVITY_GUIDE_REVIEWED_ISO = '2026-12-05';
export const RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL = 'December 5, 2026';

export const RATE_SENSITIVITY_GUIDE_TITLE =
  'How Much Does a Higher Rate Change My Mortgage Payment?';

export const RATE_SENSITIVITY_GUIDE_DESCRIPTION =
  'See how a 0.5% or 1% higher rate changes the monthly payment on one labeled example, then check each payment against example income and monthly debts.';

/**
 * Labeled example. The rate is the calculator default (thirtyYearFixed).
 * Do not substitute a different rate, and do not edit that default from this guide.
 *
 * The interest sensitivity calculator has no home-price field. It estimates
 * price as 1.25 times the loan when it figures property tax. A $400,000 home
 * with 10% down is a $360,000 loan, so that tax estimate uses $450,000.
 */
export const EXAMPLE_HOME_PRICE = 400_000;
export const EXAMPLE_DOWN_PERCENT = 10;
export const EXAMPLE_LOAN_AMOUNT = EXAMPLE_HOME_PRICE * (1 - EXAMPLE_DOWN_PERCENT / 100);
export const EXAMPLE_RATE = DEFAULT_RATES.thirtyYearFixed;
export const EXAMPLE_TERM_YEARS = 30;
export const EXAMPLE_TAX_RATE = 1.2;
export const EXAMPLE_INSURANCE_ANNUAL = 1_800;
export const EXAMPLE_ANNUAL_INCOME = 132_000;
export const EXAMPLE_MONTHLY_INCOME = EXAMPLE_ANNUAL_INCOME / 12;
export const EXAMPLE_OTHER_DEBTS = 800;

/** Price the calculator uses for property tax: loan amount times 1.25. */
export const EXAMPLE_ESTIMATED_HOME_PRICE = EXAMPLE_LOAN_AMOUNT * 1.25;
export const EXAMPLE_MONTHLY_TAX =
  (EXAMPLE_ESTIMATED_HOME_PRICE * EXAMPLE_TAX_RATE) / 100 / 12;
export const EXAMPLE_MONTHLY_INSURANCE = EXAMPLE_INSURANCE_ANNUAL / 12;
export const EXAMPLE_ANNUAL_TAX = EXAMPLE_MONTHLY_TAX * 12;

/** CFPB home loan toolkit housing rule of thumb, used as a planning line. */
export const HOUSING_SHARE_LINE = 28;
/** Fannie Mae manual total-DTI maximum before the higher matrix band. */
export const TOTAL_DEBT_SHARE_LINE = 36;

export const EXAMPLE_HOUSING_LINE_PAYMENT =
  (EXAMPLE_MONTHLY_INCOME * HOUSING_SHARE_LINE) / 100;
export const EXAMPLE_TOTAL_DEBT_LINE_PAYMENT =
  (EXAMPLE_MONTHLY_INCOME * TOTAL_DEBT_SHARE_LINE) / 100;

export const EXAMPLE_RATE_AS_OF_LABEL = RATES_AS_OF_LABEL;

/** Same steps the interest sensitivity calculator charts around the base rate. */
const RATE_CHANGES = [-1, -0.5, -0.25, 0, 0.25, 0.5, 1] as const;
export type RateChange = (typeof RATE_CHANGES)[number];

export interface RateSensitivityExampleRow {
  rateChange: RateChange;
  rate: number;
  rateLabel: string;
  monthlyPI: number;
  monthlyHousing: number;
  totalInterest: number;
  /** Rounded P&I minus the base-rate P&I. Positive means a higher payment. */
  paymentChange: number;
  housingShare: number;
  totalDebtShare: number;
  fitsHousingLine: boolean;
  fitsTotalDebtLine: boolean;
  /** True only when both planning lines are met. A false row is not a fit. */
  fitsBudget: boolean;
  /** Housing-line dollars minus this housing payment. Negative means over the line. */
  housingRoom: number;
  /** Total-debt-line dollars minus housing and other debts. Negative means over the line. */
  totalDebtRoom: number;
}

const sensitivity = calculateInterestSensitivity({
  loanAmount: EXAMPLE_LOAN_AMOUNT,
  baseRate: EXAMPLE_RATE,
  loanTerm: EXAMPLE_TERM_YEARS,
  propertyTaxRate: EXAMPLE_TAX_RATE,
  homeInsuranceAnnual: EXAMPLE_INSURANCE_ANNUAL,
});

/** Averaged up-and-down impacts the calculator prints on its ± cards. */
export const EXAMPLE_QUARTER_PCT_IMPACT = sensitivity.details.quarterPctImpact as number;
export const EXAMPLE_HALF_PCT_IMPACT = sensitivity.details.halfPctImpact as number;
export const EXAMPLE_FULL_PCT_IMPACT = sensitivity.details.fullPctImpact as number;

function chartNumbers(rateLabel: string): { monthlyPayment: number; totalInterest: number } {
  const chart = sensitivity.chartData ?? [];
  const item = chart.find((row) => String(row.rate) === rateLabel);
  const monthlyPaymentValue = item?.monthlyPayment;
  const totalInterestValue = item?.totalInterest;
  if (typeof monthlyPaymentValue !== 'number' || typeof totalInterestValue !== 'number') {
    throw new Error(`Interest sensitivity calculator did not return ${rateLabel}`);
  }
  return { monthlyPayment: monthlyPaymentValue, totalInterest: totalInterestValue };
}

function buildRows(): RateSensitivityExampleRow[] {
  const termMonths = EXAMPLE_TERM_YEARS * 12;

  const partials = RATE_CHANGES.map((rateChange) => {
    const rate = EXAMPLE_RATE + rateChange;
    const rateLabel = `${rate.toFixed(2)}%`;
    const chartRow = chartNumbers(rateLabel);

    const rawPI = monthlyPayment(EXAMPLE_LOAN_AMOUNT, rate, termMonths);
    const monthlyPI = Math.round(rawPI);
    if (monthlyPI !== chartRow.monthlyPayment) {
      throw new Error(`P&I mismatch at ${rateLabel}`);
    }

    const monthlyHousing = Math.round(rawPI + EXAMPLE_MONTHLY_TAX + EXAMPLE_MONTHLY_INSURANCE);
    const housingShare = frontEndDtiPercent(monthlyHousing, EXAMPLE_MONTHLY_INCOME);
    const totalDebtShare = backEndDtiPercent(
      monthlyHousing,
      EXAMPLE_OTHER_DEBTS,
      EXAMPLE_MONTHLY_INCOME
    );
    const fitsHousingLine = housingShare <= HOUSING_SHARE_LINE;
    const fitsTotalDebtLine = totalDebtShare <= TOTAL_DEBT_SHARE_LINE;

    return {
      rateChange,
      rate,
      rateLabel,
      monthlyPI,
      monthlyHousing,
      totalInterest: chartRow.totalInterest,
      housingShare,
      totalDebtShare,
      fitsHousingLine,
      fitsTotalDebtLine,
      fitsBudget: fitsHousingLine && fitsTotalDebtLine,
      housingRoom: EXAMPLE_HOUSING_LINE_PAYMENT - monthlyHousing,
      totalDebtRoom: EXAMPLE_TOTAL_DEBT_LINE_PAYMENT - monthlyHousing - EXAMPLE_OTHER_DEBTS,
    };
  });

  const base = partials.find((row) => row.rateChange === 0);
  if (!base) throw new Error('Missing base rate row');

  return partials.map((row) => ({
    ...row,
    paymentChange: row.monthlyPI - base.monthlyPI,
  }));
}

export const RATE_SENSITIVITY_EXAMPLE_ROWS = buildRows();

export function exampleRow(rateChange: RateChange): RateSensitivityExampleRow {
  const row = RATE_SENSITIVITY_EXAMPLE_ROWS.find((item) => item.rateChange === rateChange);
  if (!row) throw new Error(`Missing example row ${rateChange}`);
  return row;
}

export const RATE_SENSITIVITY_EXAMPLE_HREF = calcHref('interest-sensitivity', {
  loanAmount: EXAMPLE_LOAN_AMOUNT,
  baseRate: EXAMPLE_RATE,
  loanTerm: EXAMPLE_TERM_YEARS,
  propertyTaxRate: EXAMPLE_TAX_RATE,
  homeInsuranceAnnual: EXAMPLE_INSURANCE_ANNUAL,
});

const baseRow = exampleRow(0);

/**
 * DTI housing is the example P&I plus the calculator's annual tax and insurance.
 * Taxes are the calculator's 1.25 x loan estimate, not 1.2% of the $400,000 price.
 */
export const RATE_SENSITIVITY_EXAMPLE_DTI_HREF = calcHref('dti', {
  monthlyGrossIncome: EXAMPLE_MONTHLY_INCOME,
  mortgagePayment: baseRow.monthlyPI,
  propertyTax: EXAMPLE_ANNUAL_TAX,
  homeInsurance: EXAMPLE_INSURANCE_ANNUAL,
  hoaFees: 0,
  carPayments: 0,
  studentLoans: 0,
  creditCardMinimums: 0,
  personalLoans: 0,
  childSupport: 0,
  otherDebts: EXAMPLE_OTHER_DEBTS,
});

export const RATE_SENSITIVITY_GUIDE_SOURCES = [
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
    id: 'cfpbExploreRates',
    label: 'Consumer Financial Protection Bureau, explore interest rates',
    href: 'https://www.consumerfinance.gov/owning-a-home/explore-rates/',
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

export type RateSensitivityGuideSourceId = (typeof RATE_SENSITIVITY_GUIDE_SOURCES)[number]['id'];

export function guideSource(id: RateSensitivityGuideSourceId): string {
  const source = RATE_SENSITIVITY_GUIDE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Missing source ${id}`);
  return source.href;
}

const halfUp = exampleRow(0.5);
const fullUp = exampleRow(1);
const quarterUp = exampleRow(0.25);
const halfDown = exampleRow(-0.5);
const fullDown = exampleRow(-1);

export const rateSensitivityGuideFaqs: { question: string; answer: string }[] = [
  {
    question: 'How much does a 0.5% higher rate change my monthly mortgage payment?',
    answer:
      `In this labeled example (a $400,000 home, 10% down, a $360,000 loan, 30 years, and a ${EXAMPLE_RATE}% illustrative rate), principal and interest is ${formatCurrency(baseRow.monthlyPI)} a month. A rate 0.5 percentage points higher is ${formatCurrency(halfUp.monthlyPI)}, which is ${formatCurrency(halfUp.paymentChange)} more. The calculator's ±0.5% card averages that increase with the ${formatCurrency(Math.abs(halfDown.paymentChange))} decrease at a rate 0.5 points lower, and that average is ${formatCurrency(EXAMPLE_HALF_PCT_IMPACT)}. Tax and insurance in the example do not change with the rate. These figures are examples, not a quote or a forecast.`,
  },
  {
    question: 'How much does a 1% higher rate change my monthly mortgage payment?',
    answer:
      `On the same labeled example, a rate 1 percentage point higher is ${formatCurrency(fullUp.monthlyPI)} of principal and interest, which is ${formatCurrency(fullUp.paymentChange)} more than ${formatCurrency(baseRow.monthlyPI)} at ${EXAMPLE_RATE}%. The calculator's ±1% card averages that increase with the ${formatCurrency(Math.abs(fullDown.paymentChange))} decrease at a rate 1 point lower, and that average rounds to ${formatCurrency(EXAMPLE_FULL_PCT_IMPACT)}. The higher payment is an example. It is not a rate you will be offered.`,
  },
  {
    question: 'Does that higher payment still fit a 28/36 budget?',
    answer:
      `In this example, income is ${formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year and other debts are ${formatCurrency(EXAMPLE_OTHER_DEBTS)} a month. The ${EXAMPLE_RATE}% housing payment is within both the ${HOUSING_SHARE_LINE}% housing line and the ${TOTAL_DEBT_SHARE_LINE}% total-debt line, with ${formatCurrency(baseRow.housingRoom)} of room on housing and ${formatCurrency(baseRow.totalDebtRoom)} of room once other debts are included. A rate 0.25 percentage points higher is over the housing line. Rates 0.5 and 1 percentage point higher are over both lines. This page does not treat a payment over those lines as a fit.`,
  },
  {
    question: 'If one line is over and the other is under, is the payment still a fit?',
    answer:
      `No. In this example a rate 0.25 percentage points higher is over the ${HOUSING_SHARE_LINE}% housing line and under the ${TOTAL_DEBT_SHARE_LINE}% total-debt line. A share under one line does not cancel a share over the other. This page does not treat that payment as a fit for the example budget.`,
  },
  {
    question: 'Is the example rate the rate I will be offered?',
    answer:
      `No. ${EXAMPLE_RATE}% is Dett's calculator default, the Freddie Mac PMMS 30-year figure for the ${RATES_AS_OF_LABEL}. It is an illustration. Replace it with the rate you were quoted. This page does not describe where rates are now or where they are headed.`,
  },
  {
    question: 'Why is the example property tax $450 if the home price is $400,000?',
    answer:
      `The interest sensitivity calculator does not take a home price. It estimates the price as 1.25 times the loan amount when it figures property tax. On this $360,000 loan that estimate is ${formatCurrency(EXAMPLE_ESTIMATED_HOME_PRICE)}, and ${EXAMPLE_TAX_RATE}% of that is ${formatCurrency(EXAMPLE_MONTHLY_TAX)} a month. A ${EXAMPLE_TAX_RATE}% tax on the $400,000 price would be $400 a month. The tables use ${formatCurrency(EXAMPLE_MONTHLY_TAX)} so they match the prefilled calculator. The change from one rate to another is the same either way, because the tax does not change with the rate.`,
  },
  {
    question: 'Does this example payment include PMI?',
    answer:
      'No. The housing figure is principal and interest plus the calculator\'s estimated property tax and home insurance. The CFPB home loan toolkit says a loan with less than a 20% down payment generally means you buy mortgage insurance, and this example is 10% down. PMI, HOA dues, and maintenance are not in these tables. Those costs are covered in the PMI guide and the true monthly mortgage payment guide. A row inside the planning lines can still be tight once they are added.',
  },
  {
    question: 'If my total debt share is under a program maximum, does that decide the loan?',
    answer:
      `No. The CFPB says different loan products and lenders use different debt-to-income limits. Fannie Mae's maximum for manually underwritten loans is 36% of stable monthly income. That maximum can go up to 45% when the credit score and reserve requirements in the Eligibility Matrix are met, and Desktop Underwriter allows up to 50%. In this example the 1 point higher rate is over the 36% planning line and still under those higher maximums. Being under a program maximum is not the same as the payment fitting the budget, and it is not a decision on a loan.`,
  },
];
