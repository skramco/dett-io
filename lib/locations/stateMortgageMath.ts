/**
 * Server-side numbers for the "[State] Mortgage Calculator" pages
 * (app/mortgage-calculator/[slug]). Every figure comes from the shared
 * calculateMortgageCost module and the reviewed state dataset in
 * locationData.ts, so these pages, the state closing-cost pages, and the
 * interactive calculator agree.
 */

import { calculateMortgageCost } from '@/lib/calculators/mortgageCost';
import { DEFAULT_PMI_CREDIT_SCORE } from '@/lib/calculators/mortgageMath';
import { DEFAULT_RATES } from '@/lib/rates/defaultRates';
import { formatCurrency } from '@/lib/format';
import { locations, locationLabel, type LocationData } from './locationData';

const usd = formatCurrency;

export const STATE_MORTGAGE_ASSUMPTIONS = {
  loanTermYears: 30,
  downPaymentPercent: 20,
  creditScore: DEFAULT_PMI_CREDIT_SCORE,
  /** Share of gross income for the total housing payment (28% front-end ratio). */
  frontEndRatio: 0.28,
} as const;

export interface PaymentBreakdown {
  homePrice: number;
  downPayment: number;
  downPaymentPercent: number;
  loanAmount: number;
  principalAndInterest: number;
  propertyTax: number;
  insurance: number;
  pmi: number;
  total: number;
}

export interface StateMortgageFaq {
  question: string;
  answer: string;
}

export interface StateMortgagePageData {
  location: LocationData;
  label: string;
  year: number;
  interestRate: number;
  assumptions: typeof STATE_MORTGAGE_ASSUMPTIONS;
  /** Median-priced home at 20% down. */
  example: PaymentBreakdown;
  /** Same median home at 3%, 5%, 10%, and 20% down. */
  downPaymentScenarios: PaymentBreakdown[];
  /** 20% down at a range of prices. */
  priceScenarios: PaymentBreakdown[];
  /** Median home at 20% down with the rate 1 point lower and higher. */
  rateScenarios: { rate: number; total: number; principalAndInterest: number }[];
  annualPropertyTax: number;
  /** 1 = highest monthly payment of the 51 jurisdictions. */
  paymentRank: number;
  /** 1 = highest effective property tax rate of the 51 jurisdictions. */
  propertyTaxRank: number;
  jurisdictionCount: number;
  /** Gross annual income needed for the median home at 20% down (28% rule). */
  incomeNeeded: number;
  /** Home price affordable on a $100k salary at 20% down (28% rule). */
  priceOn100k: number;
  /** Deep link that opens the interactive calculator with these numbers. */
  calculatorHref: string;
  faqs: StateMortgageFaq[];
}

/** Annual insurance at a given price, scaled from the state's median-home premium. */
function insuranceAt(location: LocationData, price: number): number {
  return Math.round((location.annualInsurance / location.medianHomePrice) * price);
}

function taxAt(location: LocationData, price: number): number {
  return Math.round(price * (location.propertyTaxRate / 100));
}

export function paymentFor(
  location: LocationData,
  homePrice: number,
  downPaymentPercent: number,
  interestRate: number = DEFAULT_RATES.thirtyYearFixed,
): PaymentBreakdown {
  const downPayment = Math.round(homePrice * (downPaymentPercent / 100));
  const result = calculateMortgageCost({
    homePrice,
    downPayment,
    interestRate,
    loanTerm: STATE_MORTGAGE_ASSUMPTIONS.loanTermYears,
    propertyTax: taxAt(location, homePrice),
    homeInsurance: insuranceAt(location, homePrice),
    hoaFees: 0,
    creditScore: STATE_MORTGAGE_ASSUMPTIONS.creditScore,
    pmi: 0,
  });
  const d = result.details as Record<string, number>;
  return {
    homePrice,
    downPayment,
    downPaymentPercent,
    loanAmount: homePrice - downPayment,
    principalAndInterest: Math.round(d.principalAndInterest),
    propertyTax: Math.round(d.monthlyPropertyTax),
    insurance: Math.round(d.monthlyInsurance),
    pmi: Math.round(d.monthlyPMI ?? 0),
    total: Math.round(d.totalMonthlyPayment),
  };
}

/** Price points for the "payment by home price" table, centered on the state's median. */
function pricePoints(median: number): number[] {
  const steps = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const roundTo = median >= 500_000 ? 50_000 : 25_000;
  const points = steps.map((s) => Math.max(roundTo, Math.round((median * s) / roundTo) * roundTo));
  // Keep the exact median as the middle row so it matches the headline example.
  points[2] = median;
  return Array.from(new Set(points)).sort((a, b) => a - b);
}

/** Largest price whose 20%-down payment fits a monthly housing budget. */
function priceForBudget(location: LocationData, monthlyBudget: number, rate: number): number {
  let lo = 0;
  let hi = 10_000_000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (paymentFor(location, mid, 20, rate).total <= monthlyBudget) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo / 1000) * 1000;
}

let medianPaymentCache: Map<string, number> | null = null;
function medianPayments(): Map<string, number> {
  if (!medianPaymentCache) {
    medianPaymentCache = new Map(
      locations.map((l) => [l.slug, paymentFor(l, l.medianHomePrice, 20).total]),
    );
  }
  return medianPaymentCache;
}

export function medianMonthlyPayment(location: LocationData): number {
  return medianPayments().get(location.slug) ?? paymentFor(location, location.medianHomePrice, 20).total;
}

export function buildStateMortgagePageData(location: LocationData): StateMortgagePageData {
  const interestRate = DEFAULT_RATES.thirtyYearFixed;
  const label = locationLabel(location);
  const year = new Date(location.lastUpdated).getFullYear();
  const price = location.medianHomePrice;
  const { downPaymentPercent, loanTermYears, frontEndRatio } = STATE_MORTGAGE_ASSUMPTIONS;

  const example = paymentFor(location, price, downPaymentPercent, interestRate);
  const downPaymentScenarios = [3, 5, 10, 20].map((pct) => paymentFor(location, price, pct, interestRate));
  const priceScenarios = pricePoints(price).map((p) => paymentFor(location, p, downPaymentPercent, interestRate));
  const rateScenarios = [interestRate - 1, interestRate, interestRate + 1].map((rate) => {
    const r = Math.round(rate * 100) / 100;
    const b = paymentFor(location, price, downPaymentPercent, r);
    return { rate: r, total: b.total, principalAndInterest: b.principalAndInterest };
  });

  const payments = medianPayments();
  const paymentRank =
    [...payments.values()].filter((v) => v > example.total).length + 1;
  const propertyTaxRank =
    locations.filter((l) => l.propertyTaxRate > location.propertyTaxRate).length + 1;

  const incomeNeeded = Math.ceil((example.total * 12) / frontEndRatio / 1000) * 1000;
  const priceOn100k = priceForBudget(location, (100_000 / 12) * frontEndRatio, interestRate);
  const annualPropertyTax = taxAt(location, price);

  const params = new URLSearchParams({
    state: location.stateAbbr,
    homePrice: String(price),
    downPayment: String(example.downPayment),
    propertyTax: String(annualPropertyTax),
    homeInsurance: String(insuranceAt(location, price)),
  });
  const calculatorHref = `/calculators/mortgage-cost?${params.toString()}`;

  const fivePct = downPaymentScenarios.find((s) => s.downPaymentPercent === 5)!;
  const n = locations.length;

  const faqs: StateMortgageFaq[] = [
    {
      question: `What is the average monthly mortgage payment in ${label}?`,
      answer: `On a median-priced ${label} home of ${usd(price)} with ${downPaymentPercent}% down and a ${loanTermYears}-year fixed loan at ${interestRate}%, the full monthly payment is about ${usd(example.total)}: ${usd(example.principalAndInterest)} in principal and interest, ${usd(example.propertyTax)} in property taxes, and ${usd(example.insurance)} in homeowners insurance. That ranks #${paymentRank} highest of ${n} states and D.C. in our comparison.`,
    },
    {
      question: `How much are property taxes on a mortgage in ${label}?`,
      answer: `${label}'s effective property tax rate is about ${location.propertyTaxRate}% of home value per year (#${propertyTaxRank} highest of ${n}). On a ${usd(price)} home that is roughly ${usd(annualPropertyTax)} a year, or ${usd(example.propertyTax)} a month collected through escrow with your mortgage payment. Rates vary by county and city, so check your local assessor for an exact figure.`,
    },
    {
      question: `How much income do I need to buy a house in ${label}?`,
      answer: `Using the common 28% guideline (total housing payment no more than 28% of gross income), a median-priced ${usd(price)} home with ${downPaymentPercent}% down needs a household income of about ${usd(incomeNeeded)} a year. Lenders also look at your total debt-to-income ratio, so car loans, student loans, and credit cards lower what you can borrow.`,
    },
    {
      question: `How much house can I afford in ${label} on a $100,000 salary?`,
      answer: `About ${usd(priceOn100k)}, assuming ${downPaymentPercent}% down, a ${interestRate}% ${loanTermYears}-year fixed rate, ${label}'s ${location.propertyTaxRate}% property tax rate, typical insurance, and a housing payment of 28% of gross income (${usd((100_000 / 12) * frontEndRatio)} a month). Less down payment or other monthly debts will lower that number.`,
    },
    {
      question: `How much is PMI in ${label}?`,
      answer: `Private mortgage insurance is priced by your loan, not your state. With 5% down on a ${usd(price)} home and a ${STATE_MORTGAGE_ASSUMPTIONS.creditScore} credit score, we estimate PMI at about ${usd(fivePct.pmi)} a month, which brings the total payment to ${usd(fivePct.total)}. PMI drops off once you reach 20% equity on a conventional loan.`,
    },
    {
      question: `How much does a 1% change in mortgage rates cost in ${label}?`,
      answer: `On a median-priced ${label} home with ${downPaymentPercent}% down, a rate of ${rateScenarios[0].rate}% puts the payment at about ${usd(rateScenarios[0].total)}, while ${rateScenarios[2].rate}% pushes it to ${usd(rateScenarios[2].total)}: a difference of ${usd(rateScenarios[2].total - rateScenarios[0].total)} a month, or ${usd((rateScenarios[2].total - rateScenarios[0].total) * 12)} a year.`,
    },
  ];

  return {
    location,
    label,
    year,
    interestRate,
    assumptions: STATE_MORTGAGE_ASSUMPTIONS,
    example,
    downPaymentScenarios,
    priceScenarios,
    rateScenarios,
    annualPropertyTax,
    paymentRank,
    propertyTaxRank,
    jurisdictionCount: n,
    incomeNeeded,
    priceOn100k,
    calculatorHref,
    faqs,
  };
}
