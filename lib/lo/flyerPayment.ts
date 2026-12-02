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
  downOptions: { percent: number; downPayment: number; monthlyTotal: number }[];
  rateMoves: { rate: number; monthlyTotal: number; current: boolean }[];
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

/** Two-letter state from "Street, City, ST, 12345" or "Street, City, ST 12345". */
export function stateFromAddress(address: string): string {
  const match = /,\s*([A-Z]{2})[\s,]+\d{5}(?:-\d{4})?\s*$/.exec(address);
  return match ? match[1] : '';
}

export function computeFlyerScenario(price: number, raw: FlyerScenario, address = ''): FlyerScenarioResult {
  const scenario = normalizeScenario(raw);
  const base = monthlyAt(price, scenario, scenario.downPercent, scenario.rate);
  const details = base.details as Record<string, number>;
  const closing = calculateClosingCosts({
    homePrice: price,
    downPaymentPercent: scenario.downPercent,
    interestRate: scenario.rate,
    loanTerm: scenario.termYears,
    state: stateFromAddress(address),
    isNewConstruction: false,
    propertyTaxRate: price > 0 ? (scenario.propertyTaxAnnual / price) * 100 : 1.1,
    prepaidInsurance: scenario.insuranceAnnual,
  }).details as Record<string, number>;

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
    downOptions: [...new Set([...FLYER_DOWN_OPTIONS, scenario.downPercent])]
      .sort((a, b) => a - b)
      .map((percent) => ({
        percent,
        downPayment: Math.round((price * percent) / 100),
        monthlyTotal: (monthlyAt(price, scenario, percent, scenario.rate).details as Record<string, number>).totalMonthlyPayment,
      })),
    rateMoves: [-FLYER_RATE_STEP, 0, FLYER_RATE_STEP].map((step) => {
      const rate = Math.round((scenario.rate + step) * 1000) / 1000;
      return {
        rate,
        current: step === 0,
        monthlyTotal: (monthlyAt(price, scenario, scenario.downPercent, Math.max(0.1, rate)).details as Record<string, number>).totalMonthlyPayment,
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
