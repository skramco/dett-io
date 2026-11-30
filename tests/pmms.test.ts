import { describe, expect, it } from 'vitest';
import { parsePmmsCsv } from '../lib/rates/pmms';

describe('parsePmmsCsv', () => {
  it('returns the latest quoted week and its rates', () => {
    const csv = [
      'date,pmms30,pmms15',
      '11/3/2022,6.95,6.29',
      '11/10/2022,7.08,6.38',
      '"11/17/2022","6.61","5.98"',
      '"11/25/2026","7.21","6.54"',
    ].join('\n');

    expect(parsePmmsCsv(csv)).toEqual({
      rate30: 7.21,
      rate15: 6.54,
      asOf: '2026-11-25',
      source: 'pmms',
      sourceLabel: 'Freddie Mac PMMS',
      personalized: false,
    });
  });
});
