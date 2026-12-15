import { describe, it, expect } from 'vitest';
import { locations, getLocation } from '@/lib/locations/locationData';
import {
  buildStateMortgagePageData,
  medianMonthlyPayment,
  paymentFor,
} from '@/lib/locations/stateMortgageMath';
import { buildLocationPageData } from '@/lib/locations/locationMath';

describe('state mortgage calculator pages', () => {
  it('builds data for every state and D.C.', () => {
    for (const loc of locations) {
      const d = buildStateMortgagePageData(loc);
      expect(d.example.total).toBeGreaterThan(0);
      expect(d.example.total).toBe(medianMonthlyPayment(loc));
      expect(d.paymentRank).toBeGreaterThanOrEqual(1);
      expect(d.paymentRank).toBeLessThanOrEqual(locations.length);
      expect(d.propertyTaxRank).toBeLessThanOrEqual(locations.length);
      expect(d.faqs).toHaveLength(6);
      expect(d.priceScenarios.some((p) => p.homePrice === loc.medianHomePrice)).toBe(true);
    }
  });

  it('matches the state closing-cost page payment for the median home', () => {
    const ca = getLocation('california')!;
    expect(buildStateMortgagePageData(ca).example.total).toBe(buildLocationPageData(ca).monthlyPayment);
  });

  it('adds PMI below 20% down only', () => {
    const tx = getLocation('texas')!;
    const d = buildStateMortgagePageData(tx);
    const byPct = Object.fromEntries(d.downPaymentScenarios.map((s) => [s.downPaymentPercent, s]));
    expect(byPct[5].pmi).toBeGreaterThan(0);
    expect(byPct[20].pmi).toBe(0);
    expect(byPct[5].total).toBeGreaterThan(byPct[20].total);
  });

  it('keeps the $100k affordability answer within the 28% budget', () => {
    const oh = getLocation('ohio')!;
    const d = buildStateMortgagePageData(oh);
    const budget = (100_000 / 12) * 0.28;
    expect(paymentFor(oh, d.priceOn100k, 20).total).toBeLessThanOrEqual(budget);
    expect(paymentFor(oh, d.priceOn100k + 5000, 20).total).toBeGreaterThan(budget - 50);
  });

  it('deep-links into the calculator with the state figures', () => {
    const fl = getLocation('florida')!;
    const href = buildStateMortgagePageData(fl).calculatorHref;
    const params = new URLSearchParams(href.split('?')[1]);
    expect(href.startsWith('/calculators/mortgage-cost?')).toBe(true);
    expect(params.get('state')).toBe('FL');
    expect(Number(params.get('homePrice'))).toBe(fl.medianHomePrice);
  });
});
