import { describe, expect, it } from 'vitest';
import { addressProblem, normalizeAddress } from '../lib/rentcast/address';

describe('flyer address parsing without a comma before the city', () => {
  it('splits street and city at the street-type word', () => {
    expect(normalizeAddress('1234 Main St Irvine, CA 92620')?.query).toBe('1234 Main St, Irvine, CA, 92620');
    expect(normalizeAddress('1234 Main St Irvine CA 92620')?.query).toBe('1234 Main St, Irvine, CA, 92620');
    expect(normalizeAddress('118 Vela Ct Coto De Caza CA 92679')?.query).toBe('118 Vela Ct, Coto De Caza, CA, 92679');
    expect(normalizeAddress('5 Oak Ave W Lake Forest, CA 92630')?.query).toBe('5 Oak Ave W, Lake Forest, CA, 92630');
    expect(normalizeAddress('9 Elm Dr Apt 4 Austin TX 78701')?.query).toBe('9 Elm Dr Apt 4, Austin, TX, 78701');
  });

  it('gives the same cache key as the comma form', () => {
    expect(normalizeAddress('1234 Main St Irvine CA 92620')?.key).toBe(normalizeAddress('1234 Main St, Irvine, CA 92620')?.key);
  });

  it('keeps the comma forms working', () => {
    expect(normalizeAddress('5500 Grand Lake Dr, San Antonio, TX, 78244')?.query).toBe('5500 Grand Lake Dr, San Antonio, TX, 78244');
  });
});

describe('addressProblem', () => {
  it('is null for a good address', () => {
    expect(addressProblem('1234 Main St, Irvine, CA 92620')).toBeNull();
  });

  it('names what is missing', () => {
    expect(addressProblem('')).toMatch(/^Enter the property address/);
    expect(addressProblem('1234 Main St, Irvine, CA')).toMatch(/ZIP code/);
    expect(addressProblem('1234 Main St, Irvine 92620')).toMatch(/state/);
    expect(addressProblem('Main St, Irvine, CA 92620')).toMatch(/house number/);
    expect(addressProblem('1234 Calle Bonita Irvine, CA 92620')).toMatch(/comma between the street and the city/);
  });
});
