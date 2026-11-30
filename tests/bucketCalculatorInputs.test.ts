import { describe, expect, it } from 'vitest';
import { EMBED_CALCULATOR_SLUGS } from '../lib/embed/catalog';
import {
  bucketCalculatorInputs,
  bucketCreditScore,
  bucketMonthlyIncome,
  zip3FromFullZip,
} from '../lib/calculatorEvents/bucketCalculatorInputs';
import { calculatorEventSource, referringDomainForSource } from '../lib/calculatorEvents/source';

describe('bucketCreditScore', () => {
  it('floors to the start of a 20-point band', () => {
    expect(bucketCreditScore(741)).toBe(740);
    expect(bucketCreditScore(740)).toBe(740);
    expect(bucketCreditScore(759)).toBe(740);
    expect(bucketCreditScore(760)).toBe(760);
    expect(bucketCreditScore(739)).toBe(720);
    expect(bucketCreditScore(850)).toBe(840);
  });
});

describe('bucketMonthlyIncome', () => {
  it('converts monthly income to an annual $5k bucket and stores that divided by 12', () => {
    expect(bucketMonthlyIncome(10_000)).toBe(10_000);
    expect(bucketMonthlyIncome(10_200)).toBe(10_000);
    expect(bucketMonthlyIncome(10_417)).toBe(125_000 / 12);
  });
});

describe('bucketCalculatorInputs', () => {
  it('rounds home price and loan-like amounts to the nearest $10k and keeps rates exact', () => {
    const bucketed = bucketCalculatorInputs('mortgage-cost', {
      homePrice: 456_789,
      downPayment: 87_500,
      interestRate: 6.875,
      loanTerm: 30,
      propertyTax: 5_449,
      homeInsurance: 1_849,
      hoaFees: 250,
      pmi: 1_050,
      creditScore: 741,
      state: 'tx',
      zip: '78701',
    });

    expect(bucketed.homePrice).toBe(460_000);
    expect(bucketed.downPayment).toBe(90_000);
    expect(bucketed.interestRate).toBe(6.875);
    expect(bucketed.loanTerm).toBe(30);
    expect(bucketed.propertyTax).toBe(5_400);
    expect(bucketed.homeInsurance).toBe(1_800);
    expect(bucketed.hoaFees).toBe(300);
    expect(bucketed.pmi).toBe(1_100);
    expect(bucketed.creditScore).toBe(740);
    expect(bucketed.state).toBe('TX');
    expect(bucketed.zip3).toBe('787');
    expect(bucketed.zip).toBeUndefined();
    expect(Object.values(bucketed)).not.toContain('78701');
  });

  it('rounds annual income to the nearest $5k and leaves percentages exact', () => {
    const bucketed = bucketCalculatorInputs('affordability', {
      annualIncome: 122_400,
      monthlyDebts: 549,
      downPaymentPercent: 3.5,
      propertyTaxRate: 1.25,
      interestRate: 6.5,
    });

    expect(bucketed.annualIncome).toBe(120_000);
    expect(bucketed.monthlyDebts).toBe(500);
    expect(bucketed.downPaymentPercent).toBe(3.5);
    expect(bucketed.propertyTaxRate).toBe(1.25);
    expect(bucketed.interestRate).toBe(6.5);
  });

  it('keeps down-payment percent exact while bucketing the home price', () => {
    const bucketed = bucketCalculatorInputs('down-payment', {
      homePrice: 454_999,
      downPaymentPercent: 10.5,
      interestRate: 6.75,
      loanTerm: 30,
    });
    expect(bucketed.homePrice).toBe(450_000);
    expect(bucketed.downPaymentPercent).toBe(10.5);
    expect(bucketed.interestRate).toBe(6.75);
    expect(bucketed.loanTerm).toBe(30);
  });

  it('rounds closing costs to $1,000 and keeps selling-cost percent exact', () => {
    const bucketed = bucketCalculatorInputs('rent-vs-buy', {
      homePrice: 450_000,
      monthlyRent: 2_249,
      closingCosts: 13_500,
      sellingCosts: 6,
      investmentReturn: 7,
      yearsToAnalyze: 10,
      zip: '78701-1234',
      state: 'Texas',
    });
    expect(bucketed.closingCosts).toBe(14_000);
    expect(bucketed.sellingCosts).toBe(6);
    expect(bucketed.monthlyRent).toBe(2_200);
    expect(bucketed.investmentReturn).toBe(7);
    expect(bucketed.yearsToAnalyze).toBe(10);
    expect(bucketed.zip3).toBe('787');
    expect(bucketed.state).toBeUndefined();
  });

  it('rounds points cost and lender credit to the nearest $1,000 and keeps their rates', () => {
    const bucketed = bucketCalculatorInputs('loan-timeline', {
      loanAmount: 364_999,
      pointsCost: 4_500,
      pointsRate: 6.25,
      lenderCredit: 2_499,
      lenderCreditRate: 7.125,
      monthlyGrossIncome: 10_200,
      armInitialRate: 5.875,
      armFixedPeriod: 5,
      buydownType: '2-1',
      creditScore: 739,
    });
    expect(bucketed.loanAmount).toBe(360_000);
    expect(bucketed.pointsCost).toBe(5_000);
    expect(bucketed.pointsRate).toBe(6.25);
    expect(bucketed.lenderCredit).toBe(2_000);
    expect(bucketed.lenderCreditRate).toBe(7.125);
    expect(bucketed.monthlyGrossIncome).toBe(10_000);
    expect(bucketed.armInitialRate).toBe(5.875);
    expect(bucketed.armFixedPeriod).toBe(5);
    expect(bucketed.buydownType).toBe('2-1');
    expect(bucketed.creditScore).toBe(720);
  });

  it('drops free text, dates, emails, and a 5-digit ZIP stored under zip3', () => {
    const bucketed = bucketCalculatorInputs('interest-sensitivity', {
      loanAmount: 360_000,
      baseRate: 6.75,
      loanTerm: 30,
      homeInsuranceAnnual: 1_800,
      closingDate: '2026-12-15',
      startDate: '2026-01',
      email: 'person@example.com',
      notes: 'please call me at 555-0100',
      name: 'Jordan',
      zip: '787',
      zip3: '78701',
      ip: '203.0.113.5',
    });

    expect(bucketed).toEqual({
      baseRate: 6.75,
      homeInsuranceAnnual: 1_800,
      loanAmount: 360_000,
      loanTerm: 30,
    });
    expect(JSON.stringify(bucketed)).not.toContain('2026-12-15');
    expect(JSON.stringify(bucketed)).not.toContain('person@example.com');
    expect(JSON.stringify(bucketed)).not.toContain('78701');
  });

  it('keeps closed enums and booleans and drops unknown strings', () => {
    const bucketed = bucketCalculatorInputs('va', {
      homePrice: 400_000,
      loanPurpose: 'purchase',
      serviceType: 'regular',
      firstTimeUse: true,
      disabilityExempt: false,
      region: 'west',
      familySize: 4,
      loanPurposeNote: 'veteran in Austin',
      pmiType: 'not-a-type',
    });
    expect(bucketed.loanPurpose).toBe('purchase');
    expect(bucketed.serviceType).toBe('regular');
    expect(bucketed.firstTimeUse).toBe(true);
    expect(bucketed.disabilityExempt).toBe(false);
    expect(bucketed.region).toBe('west');
    expect(bucketed.familySize).toBe(4);
    expect(bucketed.loanPurposeNote).toBeUndefined();
    expect(bucketed.pmiType).toBeUndefined();
  });

  it('accepts an already-bucketed zip3 and ignores an incomplete ZIP', () => {
    expect(zip3FromFullZip('787')).toBeNull();
    expect(zip3FromFullZip(78701)).toBe('787');
    const bucketed = bucketCalculatorInputs('closing-costs', {
      homePrice: 450_000,
      isNewConstruction: true,
      zip3: '787',
      state: 'TX',
    });
    expect(bucketed.zip3).toBe('787');
    expect(bucketed.state).toBe('TX');
    expect(bucketed.isNewConstruction).toBe(true);
  });

  it('is idempotent, including monthly income', () => {
    const once = bucketCalculatorInputs('dti', {
      monthlyGrossIncome: 10_417,
      mortgagePayment: 2_249,
      creditCardMinimums: 150,
    });
    expect(bucketCalculatorInputs('dti', once)).toEqual(once);
    expect(once.monthlyGrossIncome).toBe(125_000 / 12);
    expect(once.mortgagePayment).toBe(2_200);
    expect(once.creditCardMinimums).toBe(200);
  });

  it('returns an empty object for an unknown calculator', () => {
    expect(bucketCalculatorInputs('extra-payment', { loanAmount: 360_000 })).toEqual({});
    expect(EMBED_CALCULATOR_SLUGS).toHaveLength(16);
  });
});

describe('calculator event source', () => {
  it('uses embed, then /lo/, then site', () => {
    expect(calculatorEventSource(true, '/embed/affordability')).toBe('embed');
    expect(calculatorEventSource(true, '/lo/casey')).toBe('embed');
    expect(calculatorEventSource(false, '/lo/casey')).toBe('lo');
    expect(calculatorEventSource(false, '/calculators/pmi')).toBe('site');
    expect(calculatorEventSource(false, '/lo')).toBe('site');
  });

  it('keeps a hostname only for embeds', () => {
    expect(referringDomainForSource('embed', 'https://www.broker-site.com/listings?q=1')).toBe(
      'broker-site.com'
    );
    expect(referringDomainForSource('site', 'https://www.broker-site.com/listings?q=1')).toBeNull();
    expect(referringDomainForSource('lo', 'https://evil.example/path')).toBeNull();
    expect(referringDomainForSource('embed', 'https://dett.io/embed/pmi')).toBeNull();
  });
});
