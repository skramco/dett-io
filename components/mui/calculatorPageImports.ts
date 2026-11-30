import type { ComponentType } from 'react';

type CalculatorPageModule = { default: ComponentType };

/**
 * Same slug import map the embed widget uses. Loan officer pages load these
 * page components so the calculator UI and its StickyResultBar stay the
 * ones already shipped. Do not fork the math here.
 */
export const calculatorPageImports: Record<string, () => Promise<CalculatorPageModule>> = {
  'mortgage-cost': () => import('@/app/calculators/mortgage-cost/page'),
  affordability: () => import('@/app/calculators/affordability/page'),
  'down-payment': () => import('@/app/calculators/down-payment/page'),
  'rent-vs-buy': () => import('@/app/calculators/rent-vs-buy/page'),
  refinance: () => import('@/app/calculators/refinance/page'),
  'cash-out-refi': () => import('@/app/calculators/cash-out-refi/page'),
  'recast-vs-refi': () => import('@/app/calculators/recast-vs-refi/page'),
  'loan-timeline': () => import('@/app/calculators/loan-timeline/page'),
  payoff: () => import('@/app/calculators/payoff/page'),
  'interest-sensitivity': () => import('@/app/calculators/interest-sensitivity/page'),
  amortization: () => import('@/app/calculators/amortization/page'),
  dti: () => import('@/app/calculators/dti/page'),
  'closing-costs': () => import('@/app/calculators/closing-costs/page'),
  pmi: () => import('@/app/calculators/pmi/page'),
  fha: () => import('@/app/calculators/fha/page'),
  va: () => import('@/app/calculators/va/page'),
};
