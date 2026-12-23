import { calculateClosingCosts } from '@/lib/calculators/closingCosts';
import { calculateMortgageCost } from '@/lib/calculators/mortgageCost';
import { DEFAULT_PMI_CREDIT_SCORE } from '@/lib/calculators/mortgageMath';
import { DEFAULT_RATES } from '@/lib/rates/defaultRates';
import { FLYER_DEFAULT_DOWN_PAYMENT_PERCENT, type FlyerData } from '@/lib/lo/flyer';

/**
 * The flyer's built-in calculator. The price comes from the listing and is
 * never edited; everything else starts from sample assumptions the buyer can
 * change. Math comes from the Dett calculators (True Monthly Cost, Closing
 * Costs), so the flyer and the full calculators always agree.
 */
export interface FlyerScenario {
  downPercent: number;
  rate: number;
  termYears: 15 | 20 | 30;
  creditScore: number;
  propertyTaxAnnual: number;
  insuranceAnnual: number;
  hoaMonthly: number;
}

export interface FlyerScenarioResult {
  price: number;
  downPayment: number;
  loanAmount: number;
  monthlyTotal: number;
  principalAndInterest: number;
  propertyTax: number;
  insurance: number;
  hoa: number;
  pmi: number;
  closingCosts: number;
  cashToClose: number;
  /** Gross yearly income where the housing payment is 28% of income. */
  incomeToQualify: number;
  /** Estimated APR for the chosen down payment and rate. See estimateApr. */
  apr: number;
  /** Fees counted as prepaid finance charges in the APR. */
  financeCharges: number;
  downOptions: { percent: number; downPayment: number; monthlyTotal: number; apr: number }[];
  rateMoves: { rate: number; monthlyTotal: number; current: boolean; apr: number }[];
}

/** Housing-cost share of gross income used for "income to qualify". */
export const FLYER_FRONT_END_RATIO = 0.28;
/** Sample insurance when the officer gave none: 0.35% of price per year. */
export const FLYER_SAMPLE_INSURANCE_RATE = 0.0035;
/** Sample property tax when the listing has none: 1.1% of price per year. */
export const FLYER_SAMPLE_TAX_RATE = 0.011;
export const FLYER_DOWN_OPTIONS = [5, 10, 20] as const;
export const FLYER_RATE_STEP = 0.5;
export const FLYER_TERMS = [30, 20, 15] as const;
export const FLYER_CREDIT_SCORES = [
  { value: 760, label: '760 or higher' },
  { value: 740, label: '740 – 759' },
  { value: 720, label: '720 – 739' },
  { value: 700, label: '700 – 719' },
  { value: 680, label: '680 – 699' },
  { value: 660, label: '660 – 679' },
  { value: 620, label: '620 – 659' },
] as const;

export function defaultRateForTerm(termYears: number): number {
  if (termYears === 15) return DEFAULT_RATES.fifteenYearFixed;
  if (termYears === 20) return Math.round(((DEFAULT_RATES.thirtyYearFixed + DEFAULT_RATES.fifteenYearFixed) / 2) * 100) / 100;
  return DEFAULT_RATES.thirtyYearFixed;
}

export function defaultFlyerScenario(flyer: Pick<FlyerData, 'listPrice' | 'annualPropertyTax' | 'insuranceAnnual' | 'hoaMonthly' | 'downPaymentPercent'>): FlyerScenario {
  const price = flyer.listPrice ?? 0;
  return {
    downPercent: flyer.downPaymentPercent ?? FLYER_DEFAULT_DOWN_PAYMENT_PERCENT,
    rate: DEFAULT_RATES.thirtyYearFixed,
    termYears: 30,
    creditScore: DEFAULT_PMI_CREDIT_SCORE,
    propertyTaxAnnual: Math.round(flyer.annualPropertyTax ?? price * FLYER_SAMPLE_TAX_RATE),
    insuranceAnnual: Math.round(flyer.insuranceAnnual ?? price * FLYER_SAMPLE_INSURANCE_RATE),
    hoaMonthly: flyer.hoaMonthly ?? 0,
  };
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Keeps buyer-typed values in ranges the calculators handle. */
export function normalizeScenario(input: FlyerScenario): FlyerScenario {
  const term = FLYER_TERMS.includes(input.termYears) ? input.termYears : 30;
  return {
    downPercent: Math.round(clamp(input.downPercent, 0, 100) * 100) / 100,
    rate: Math.round(clamp(input.rate, 0.1, 20) * 1000) / 1000,
    termYears: term,
    creditScore: Math.round(clamp(input.creditScore, 300, 850)),
    propertyTaxAnnual: Math.round(clamp(input.propertyTaxAnnual, 0, 10_000_000)),
    insuranceAnnual: Math.round(clamp(input.insuranceAnnual, 0, 1_000_000)),
    hoaMonthly: Math.round(clamp(input.hoaMonthly, 0, 100_000) * 100) / 100,
  };
}

function monthlyAt(price: number, scenario: FlyerScenario, downPercent: number, rate: number): ReturnType<typeof calculateMortgageCost> {
  return calculateMortgageCost({
    homePrice: price,
    downPayment: (price * downPercent) / 100,
    interestRate: rate,
    loanTerm: scenario.termYears,
    propertyTax: scenario.propertyTaxAnnual,
    homeInsurance: scenario.insuranceAnnual,
    hoaFees: scenario.hoaMonthly,
    creditScore: scenario.creditScore,
    pmi: 0,
  });
}

/**
 * Estimated APR (Reg Z appendix J actuarial method, monthly periods). Prepaid
 * finance charges are the lender fees, prepaid interest and upfront PMI from
 * the Closing Costs calculator; monthly PMI runs until the scheduled balance
 * reaches 78% of the price. Dett is not the creditor, so this is an estimate
 * on the sample fees, never a quoted APR.
 */
export function estimateApr(input: {
  loanAmount: number;
  rate: number;
  termYears: number;
  financeCharges: number;
  monthlyPmi: number;
  price: number;
}): number {
  const { loanAmount, rate, termYears, financeCharges, monthlyPmi, price } = input;
  const months = termYears * 12;
  const amountFinanced = loanAmount - financeCharges;
  if (loanAmount <= 0 || amountFinanced <= 0 || months <= 0) return rate;
  const r = rate / 100 / 12;
  const pi = r === 0 ? loanAmount / months : (loanAmount * r) / (1 - (1 + r) ** -months);
  const payments: number[] = [];
  let balance = loanAmount;
  for (let m = 0; m < months; m += 1) {
    const pmi = monthlyPmi > 0 && balance > price * 0.78 ? monthlyPmi : 0;
    payments.push(pi + pmi);
    balance -= pi - balance * r;
  }
  const presentValue = (monthly: number) => payments.reduce((sum, pay, i) => sum + pay / (1 + monthly) ** (i + 1), 0);
  let low = 0;
  let high = 0.05;
  for (let i = 0; i < 80; i += 1) {
    const mid = (low + high) / 2;
    if (presentValue(mid) > amountFinanced) low = mid;
    else high = mid;
  }
  return Math.round(((low + high) / 2) * 12 * 100 * 1000) / 1000;
}

function closingFor(price: number, scenario: FlyerScenario, downPercent: number, rate: number, address: string) {
  return calculateClosingCosts({
    homePrice: price,
    downPaymentPercent: downPercent,
    interestRate: rate,
    loanTerm: scenario.termYears,
    state: stateFromAddress(address),
    isNewConstruction: false,
    propertyTaxRate: price > 0 ? (scenario.propertyTaxAnnual / price) * 100 : 1.1,
    prepaidInsurance: scenario.insuranceAnnual,
  });
}

/** Lender fees, prepaid interest and upfront PMI: the APR's prepaid finance charges. */
export function prepaidFinanceCharges(lineItems: readonly { name: string; category: string; amount: number }[]): number {
  return lineItems
    .filter((item) => item.category === 'lender' || /^Prepaid Interest|^PMI/.test(item.name))
    .reduce((sum, item) => sum + item.amount, 0);
}

function aprAt(price: number, scenario: FlyerScenario, downPercent: number, rate: number, address: string): { apr: number; charges: number } {
  const cost = monthlyAt(price, scenario, downPercent, rate).details as Record<string, number>;
  const charges = prepaidFinanceCharges(closingFor(price, scenario, downPercent, rate, address).lineItems);
  return {
    charges,
    apr: estimateApr({
      loanAmount: cost.loanAmount,
      rate,
      termYears: scenario.termYears,
      financeCharges: charges,
      monthlyPmi: cost.monthlyPMI,
      price,
    }),
  };
}

/** Two-letter state from "Street, City, ST, 12345" or "Street, City, ST 12345". */
export function stateFromAddress(address: string): string {
  const match = /,\s*([A-Z]{2})[\s,]+\d{5}(?:-\d{4})?\s*$/.exec(address);
  return match ? match[1] : '';
}

export function computeFlyerScenario(price: number, raw: FlyerScenario, address = ''): FlyerScenarioResult {
  const scenario = normalizeScenario(raw);
  const base = monthlyAt(price, scenario, scenario.downPercent, scenario.rate);
  const details = base.details as Record<string, number>;
  const closing = closingFor(price, scenario, scenario.downPercent, scenario.rate, address).details as Record<string, number>;
  const current = aprAt(price, scenario, scenario.downPercent, scenario.rate, address);

  const monthlyTotal = details.totalMonthlyPayment;
  return {
    price,
    downPayment: Math.round((price * scenario.downPercent) / 100),
    loanAmount: Math.round(details.loanAmount),
    monthlyTotal,
    principalAndInterest: details.principalAndInterest,
    propertyTax: details.monthlyPropertyTax,
    insurance: details.monthlyInsurance,
    hoa: details.monthlyHOA,
    pmi: details.monthlyPMI,
    closingCosts: Math.round(closing.netClosingCosts),
    cashToClose: Math.round(closing.totalCashNeeded),
    incomeToQualify: Math.round((monthlyTotal * 12) / FLYER_FRONT_END_RATIO),
    apr: current.apr,
    financeCharges: Math.round(current.charges),
    downOptions: [...new Set([...FLYER_DOWN_OPTIONS, scenario.downPercent])]
      .sort((a, b) => a - b)
      .map((percent) => ({
        percent,
        downPayment: Math.round((price * percent) / 100),
        monthlyTotal: (monthlyAt(price, scenario, percent, scenario.rate).details as Record<string, number>).totalMonthlyPayment,
        apr: aprAt(price, scenario, percent, scenario.rate, address).apr,
      })),
    rateMoves: [-FLYER_RATE_STEP, 0, FLYER_RATE_STEP].map((step) => {
      const rate = Math.round((scenario.rate + step) * 1000) / 1000;
      return {
        rate,
        current: step === 0,
        monthlyTotal: (monthlyAt(price, scenario, scenario.downPercent, Math.max(0.1, rate)).details as Record<string, number>).totalMonthlyPayment,
        apr: aprAt(price, scenario, scenario.downPercent, Math.max(0.1, rate), address).apr,
      };
    }),
  };
}

/** Short URL keys so an emailed or printed link reopens the buyer's numbers. */
const PARAMS: Record<keyof FlyerScenario, string> = {
  downPercent: 'down',
  rate: 'rate',
  termYears: 'term',
  creditScore: 'score',
  propertyTaxAnnual: 'tax',
  insuranceAnnual: 'ins',
  hoaMonthly: 'hoa',
};

export function scenarioToSearch(scenario: FlyerScenario): string {
  const params = new URLSearchParams();
  for (const [key, name] of Object.entries(PARAMS) as [keyof FlyerScenario, string][]) {
    params.set(name, String(scenario[key]));
  }
  return params.toString();
}

export function scenarioFromSearch(search: string, fallback: FlyerScenario): FlyerScenario {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const next = { ...fallback };
  let changed = false;
  for (const [key, name] of Object.entries(PARAMS) as [keyof FlyerScenario, string][]) {
    const raw = params.get(name);
    if (raw === null || raw.trim() === '') continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    (next as Record<string, number>)[key] = value;
    changed = true;
  }
  return changed ? normalizeScenario(next) : fallback;
}

/** "7.35%": APRs print with two decimals. */
export function aprText(apr: number): string {
  return `${apr.toFixed(2)}%`;
}

/**
 * The flyer's mobile bar: what income this home takes, and, once the buyer
 * gives their yearly income, whether it covers that. Income needed rounds to
 * the nearest $1,000. Debts are not counted: the bar says so.
 */
export type FlyerAffordability =
  | { kind: 'needs'; incomeNeeded: number }
  | { kind: 'covers' | 'short'; incomeNeeded: number; income: number; gap: number };

export function flyerAffordability(incomeToQualify: number, income: number | null): FlyerAffordability {
  const incomeNeeded = Math.round(incomeToQualify / 1000) * 1000;
  if (income === null || !Number.isFinite(income) || income <= 0) return { kind: 'needs', incomeNeeded };
  const gap = Math.round(Math.abs(incomeToQualify - income) / 1000) * 1000;
  return { kind: income >= incomeToQualify ? 'covers' : 'short', incomeNeeded, income, gap };
}

/** URL key for the buyer's yearly income, kept beside the scenario keys. */
export const FLYER_INCOME_PARAM = 'inc';

export function incomeFromSearch(search: string): number | null {
  const raw = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get(FLYER_INCOME_PARAM);
  if (raw === null || raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}
