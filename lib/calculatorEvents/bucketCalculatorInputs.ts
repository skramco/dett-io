import { EMBED_CALCULATOR_SLUGS } from '../embed/catalog';
import { STATE_CLOSING_CUSTOMS } from '../calculators/closingCosts';

/**
 * Anonymous calculator-usage bucketing.
 *
 * Identifying amounts are coarsened before they are stored:
 * - Home price and loan-like amounts → nearest $10,000
 * - Annual income → nearest $5,000
 * - Monthly income → ×12, nearest $5,000 annual, stored as that annual bucket / 12
 * - Credit score → 20-point bands, floored to the band start (741 → 740, the 740–759 band)
 * - ZIP → `zip3` (first 3 digits of a complete 5-digit ZIP). A 5-digit ZIP is never stored.
 * - Other currency (rent, debts, insurance, HOA, extra payments, fees) → nearest $100
 * - Closing costs, points cost, and lender credits → nearest $1,000
 * - Rates, terms, percentages, year/month/day counts, enums, and booleans stay exact
 *
 * Unknown keys and free text are dropped, including `closingDate`, `startDate`,
 * email, and notes. Re-bucketing a bucketed object is idempotent.
 */

export type BucketedValue = number | string | boolean;
export type BucketedInputs = { [key: string]: BucketedValue };

const TEN_THOUSAND = new Set([
  'homePrice',
  'homeValue',
  'loanAmount',
  'currentBalance',
  'downPayment',
  'cashOutAmount',
  'lumpSumAmount',
]);

const FIVE_THOUSAND_ANNUAL = new Set(['annualIncome']);

const MONTHLY_INCOME = new Set(['monthlyGrossIncome']);

const CREDIT_SCORE = new Set(['creditScore']);

/** Closing costs, discount points, and lender credits. */
const THOUSAND = new Set(['closingCosts', 'pointsCost', 'lenderCredit']);

/** Rent, debts, insurance, HOA, extra payments, and fees. */
const HUNDRED = new Set([
  'propertyTax',
  'homeInsurance',
  'hoaFees',
  'pmi',
  'monthlyDebts',
  'homeInsuranceAnnual',
  'monthlyRent',
  'currentMonthlyPayment',
  'recastFee',
  'otherMonthlyDebts',
  'targetMonthlySavings',
  'propertyTaxAnnual',
  'extraMonthlyPayment',
  'extraAnnualPayment',
  'extraMonthly',
  'extraAnnual',
  'biweeklyFee',
  'mortgagePayment',
  'carPayments',
  'studentLoans',
  'creditCardMinimums',
  'personalLoans',
  'childSupport',
  'otherDebts',
  'prepaidInsurance',
  'originationFee',
  'appraisalFee',
  'inspectionFee',
  'titleInsurance',
  'titleSearch',
  'attorneyFee',
  'recordingFee',
  'transferTax',
  'surveyFee',
  // Closing-cost line item in dollars, not a credit report.
  'creditReport',
  'floodCert',
]);

/** Rates, terms, percentages, and counts. `sellingCosts` is a percent of price. */
const EXACT = new Set([
  'interestRate',
  'loanTerm',
  'currentRate',
  'yearsRemaining',
  'newRate',
  'newTerm',
  'rentInflation',
  'homeAppreciation',
  'propertyTaxRate',
  'maintenanceRate',
  'pmiRate',
  'investmentReturn',
  'yearsToAnalyze',
  'downPaymentPercent',
  'expectedYearsInHome',
  'expectedMoveYear',
  'parRate',
  'fixedRate',
  'pointsRate',
  'lenderCreditRate',
  'armInitialRate',
  'armFixedPeriod',
  'armAdjustmentFrequency',
  'armInitialCap',
  'armMargin',
  'armAdjustmentCap',
  'armLifetimeCap',
  'expectedIndexRate',
  'fifteenYearRate',
  'baseRate',
  'lumpSumYear',
  'sellerCreditPercent',
  'originationFeePercent',
  'taxEscrowMonths',
  'insuranceEscrowMonths',
  'prepaidInterestDays',
  'sellingCosts',
  'familySize',
  'savingsRate',
  'alternativeRate',
]);

const BOOLEANS = new Set([
  'isNewConstruction',
  'firstTimeUse',
  'disabilityExempt',
  'recastOption',
]);

const ENUMS: Record<string, readonly string[]> = {
  pmiType: ['borrower-paid', 'lender-paid', 'single-premium'],
  buydownType: ['none', '3-2-1', '2-1', '1-0'],
  loanPurpose: ['purchase', 'cash-out', 'irrrl'],
  serviceType: ['regular', 'reserves-guard', 'surviving-spouse'],
  region: ['northeast', 'midwest', 'south', 'west'],
};

const STATE_CODES = new Set(Object.keys(STATE_CLOSING_CUSTOMS));

/** Floor a credit score to the start of its 20-point band. 741 → 740. */
export function bucketCreditScore(score: number): number {
  return Math.floor(score / 20) * 20;
}

/**
 * Monthly income is not kept more precise than the annual $5,000 rule.
 * 10200 × 12 = 122400 → 120000 annual → 10000 stored.
 */
export function bucketMonthlyIncome(monthly: number): number {
  const annual = Math.round((monthly * 12) / 5_000) * 5_000;
  return annual / 12;
}

function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value;
}

/** First 3 digits of a complete 5-digit ZIP (optional ZIP+4). Never a 5-digit code. */
export function zip3FromFullZip(value: unknown): string | null {
  let digits: string | null = null;
  if (typeof value === 'number' && Number.isInteger(value) && value >= 10_000 && value <= 99_999) {
    digits = String(value);
  } else if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{5})(?:-\d{4})?$/);
    digits = match ? match[1] : null;
  }
  return digits ? digits.slice(0, 3) : null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function bucketCalculatorInputs(slug: string, inputs: unknown): BucketedInputs {
  if (!(EMBED_CALCULATOR_SLUGS as readonly string[]).includes(slug) || !isPlainObject(inputs)) {
    return {};
  }

  const out: BucketedInputs = {};
  let zip3: string | null = null;
  let zipProvided = false;

  for (const [key, value] of Object.entries(inputs)) {
    if (key === 'zip') {
      zipProvided = true;
      zip3 = zip3FromFullZip(value);
      continue;
    }
    if (key === 'zip3' || key === 'closingDate' || key === 'startDate') continue;

    if (key === 'state') {
      if (typeof value === 'string') {
        const code = value.trim().toUpperCase();
        if (STATE_CODES.has(code)) out.state = code;
      }
      continue;
    }

    const enumValues = ENUMS[key];
    if (enumValues) {
      if (typeof value === 'string' && enumValues.includes(value)) out[key] = value;
      continue;
    }

    if (BOOLEANS.has(key)) {
      if (typeof value === 'boolean') out[key] = value;
      continue;
    }

    const numeric = asFiniteNumber(value);
    if (numeric == null) continue;

    if (TEN_THOUSAND.has(key)) out[key] = roundToNearest(numeric, 10_000);
    else if (FIVE_THOUSAND_ANNUAL.has(key)) out[key] = roundToNearest(numeric, 5_000);
    else if (MONTHLY_INCOME.has(key)) out[key] = bucketMonthlyIncome(numeric);
    else if (CREDIT_SCORE.has(key)) out[key] = bucketCreditScore(numeric);
    else if (THOUSAND.has(key)) out[key] = roundToNearest(numeric, 1_000);
    else if (HUNDRED.has(key)) out[key] = roundToNearest(numeric, 100);
    else if (EXACT.has(key)) out[key] = numeric;
  }

  if (!zipProvided && !zip3) {
    const rawZip3 = inputs.zip3;
    if (typeof rawZip3 === 'string' && /^\d{3}$/.test(rawZip3)) zip3 = rawZip3;
  }
  if (zip3) out.zip3 = zip3;

  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}
