import { describe, expect, it } from 'vitest';
import { flyerStickyBarCopy } from '../components/lo/flyer/FlyerStickyBar';
import { flyerAffordability, incomeFromSearch } from '../lib/lo/flyerPayment';

describe('flyer affordability bar', () => {
  it('names the income the home takes before the buyer gives theirs', () => {
    const result = flyerAffordability(1_234_567, null);
    expect(result).toEqual({ kind: 'needs', incomeNeeded: 1_235_000 });
    const copy = flyerStickyBarCopy(result, 10);
    expect(copy.label).toBe('Income to afford this home, 10% down');
    expect(copy.value).toBe('About $1,235,000/yr');
    expect(copy.action).toBe('Check mine');
  });

  it('says the income fits when it covers the home', () => {
    const result = flyerAffordability(140_400, 150_000);
    expect(result.kind).toBe('covers');
    expect(flyerStickyBarCopy(result, 20).label).toBe('Your income fits this home');
  });

  it('says how far short the income is', () => {
    const result = flyerAffordability(1_200_000, 150_000);
    expect(result).toMatchObject({ kind: 'short', gap: 1_050_000 });
    expect(flyerStickyBarCopy(result, 10).label).toBe('About $1,050,000/yr short');
  });

  it('ignores an empty or bad income', () => {
    expect(flyerAffordability(100_000, 0).kind).toBe('needs');
    expect(incomeFromSearch('?inc=')).toBeNull();
    expect(incomeFromSearch('?inc=abc')).toBeNull();
    expect(incomeFromSearch('?down=10&inc=185000')).toBe(185_000);
  });
});
