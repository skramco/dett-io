import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../app/api/rates/route';
import {
  CALCULATOR_RATE_KEYS,
  DEFAULT_RATES,
  RATES_AS_OF_ISO,
  RATES_AS_OF_LABEL,
  formatRateWeekLabel,
} from '../lib/rates/defaultRates';
import { getMarketRates } from '../lib/rates';
import { parsePmmsCsv, pmmsProvider } from '../lib/rates/pmms';
import {
  GENERIC_MARKET_AVERAGE_LABEL,
  rateKeysForCalculator,
  servedRateAttribution,
} from '../lib/rates/servedRateLabel';
import type { MarketRates } from '../lib/rates/types';

vi.mock('../lib/rates', () => ({
  getMarketRates: vi.fn(),
}));

const root = path.resolve(__dirname, '..');

function pmms(overrides: Partial<MarketRates> = {}): MarketRates {
  return {
    rate30: 7.21,
    rate15: 6.54,
    asOf: '2026-11-25',
    source: 'pmms',
    sourceLabel: 'Freddie Mac PMMS',
    personalized: false,
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('defaultRates fallback (ENG-598)', () => {
  it('stores the November 25, 2026 PMMS 30-year and 15-year figures', () => {
    expect(RATES_AS_OF_ISO).toBe('2026-11-25');
    expect(RATES_AS_OF_LABEL).toBe('week of November 25, 2026');
    expect(formatRateWeekLabel(RATES_AS_OF_ISO)).toBe(RATES_AS_OF_LABEL);
    expect(DEFAULT_RATES.thirtyYearFixed).toBe(7.21);
    expect(DEFAULT_RATES.fifteenYearFixed).toBe(6.54);
    expect(DEFAULT_RATES.fiveOneArm).toBe(5.75);
    expect(DEFAULT_RATES.fha30).toBe(6.5);
    expect(DEFAULT_RATES.va30).toBe(6.25);
  });

  it('reminds maintainers to refresh at least monthly and stay within about 5 weeks', () => {
    const source = readFileSync(path.join(root, 'lib/rates/defaultRates.ts'), 'utf8');
    expect(source).toMatch(/at least monthly/i);
    expect(source).toMatch(/5 weeks/);
    expect(source).toMatch(/not PMMS/i);
  });
});

describe('servedRateAttribution', () => {
  it('uses the CSV week for a live PMMS 30-year calculator', () => {
    const attribution = servedRateAttribution({
      rates: pmms({ asOf: '2026-01-08', rate30: 6.16 }),
      rateKeys: ['thirtyYearFixed'],
    });
    expect(attribution?.text).toBe('Freddie Mac PMMS, week of January 8, 2026');
    expect(attribution?.attributesToPmms).toBe(true);
    expect(attribution?.weekLabel).toBe('week of January 8, 2026');
  });

  it('uses the stored week when the feed is unavailable', () => {
    const attribution = servedRateAttribution({
      rates: null,
      rateKeys: CALCULATOR_RATE_KEYS['mortgage-cost'],
    });
    expect(attribution?.text).toBe('Freddie Mac PMMS, week of November 25, 2026');
    expect(attribution?.weekLabel).toBe(RATES_AS_OF_LABEL);
  });

  it('does not attribute FHA, VA, or a 5/1 ARM mix to Freddie Mac PMMS', () => {
    for (const slug of ['fha', 'va', 'loan-timeline'] as const) {
      const live = servedRateAttribution({
        rates: pmms(),
        rateKeys: CALCULATOR_RATE_KEYS[slug],
      });
      const fallback = servedRateAttribution({
        rates: null,
        rateKeys: CALCULATOR_RATE_KEYS[slug],
      });
      expect(live?.text).toBe(`${GENERIC_MARKET_AVERAGE_LABEL}, ${RATES_AS_OF_LABEL}`);
      expect(fallback?.text).toBe(live?.text);
      expect(live?.attributesToPmms).toBe(false);
      expect(live?.text).not.toMatch(/Freddie/);
    }
  });

  it('does not print Freddie Mac PMMS for a non-PMMS provider', () => {
    const named = servedRateAttribution({
      rates: pmms({
        source: 'ratesboard',
        sourceLabel: 'Ratesboard',
        asOf: '2026-03-05',
      }),
      rateKeys: ['thirtyYearFixed'],
    });
    expect(named?.text).toBe('Ratesboard, week of March 5, 2026');
    expect(named?.attributesToPmms).toBe(false);

    const mislabeled = servedRateAttribution({
      rates: pmms({ source: 'other', sourceLabel: 'Freddie Mac PMMS' }),
      rateKeys: ['thirtyYearFixed'],
    });
    expect(mislabeled?.text).toBe(`${GENERIC_MARKET_AVERAGE_LABEL}, ${RATES_AS_OF_LABEL}`);
    expect(mislabeled?.attributesToPmms).toBe(false);
  });

  it('treats a PMMS snapshot that is missing the 15-year series as mixed', () => {
    const attribution = servedRateAttribution({
      rates: pmms({ rate15: null }),
      rateKeys: ['thirtyYearFixed', 'fifteenYearFixed'],
    });
    expect(attribution?.attributesToPmms).toBe(false);
    expect(attribution?.weekLabel).toBe(RATES_AS_OF_LABEL);
  });

  it('renders nothing for a calculator with no rate inputs and a generic week when the product is unknown', () => {
    expect(servedRateAttribution({ rates: null, rateKeys: [] })).toBeNull();
    expect(rateKeysForCalculator('dti')).toEqual([]);
    expect(rateKeysForCalculator('not-a-calculator')).toBeNull();
    expect(
      servedRateAttribution({ rates: pmms(), rateKeys: rateKeysForCalculator('not-a-calculator') })?.text
    ).toBe(`${GENERIC_MARKET_AVERAGE_LABEL}, ${RATES_AS_OF_LABEL}`);
  });
});

describe('calculator widgets mount an as-of note', () => {
  it('passes the same calculator slug the page already uses', () => {
    const dir = path.join(root, 'app/calculators');
    const pages = readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(dir, entry.name, 'page.tsx'))
      .filter((page) => existsSync(page));

    expect(pages.length).toBeGreaterThan(10);
    for (const page of pages) {
      const source = readFileSync(page, 'utf8');
      if (!source.includes('useLiveRateDefaults')) continue;
      expect(source, page).toContain('<MarketRateNote');
      const slugs = [...source.matchAll(/calculatorSlug="([^"]+)"/g)].map((match) => match[1]);
      expect(slugs.length, page).toBeGreaterThanOrEqual(2);
      expect(new Set(slugs).size, page).toBe(1);
    }
  });
});

describe('PMMS failure logging', () => {
  it('logs a parse error before throwing', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => parsePmmsCsv('not,a,pmms,file\n1,2,3,4')).toThrow(/header missing/);
    expect(errorSpy).toHaveBeenCalledWith(
      '[rates] PMMS parse failed:',
      'PMMS CSV header missing expected columns'
    );
  });

  it('parses an unquoted PMMS row without logging', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const rates = parsePmmsCsv(
      'date,pmms30,pmms30p,pmms15,pmms15p,pmms51,pmms51p,pmms51m,pmms51spread\n11/25/2026,7.21,,6.54,,,,,\n'
    );
    expect(rates).toMatchObject({
      rate30: 7.21,
      rate15: 6.54,
      asOf: '2026-11-25',
      source: 'pmms',
      sourceLabel: 'Freddie Mac PMMS',
    });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('logs the HTTP status before a failed fetch bubbles', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('nope', { status: 503 }))
    );
    await expect(pmmsProvider.fetchRates()).rejects.toThrow(/status 503/);
    expect(errorSpy).toHaveBeenCalledWith('[rates] PMMS fetch failed:', { status: 503 });
  });
});

describe('GET /api/rates', () => {
  it('logs when the response is { rates: null }', async () => {
    vi.mocked(getMarketRates).mockResolvedValue(null);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await GET(new NextRequest('http://localhost/api/rates'));
    expect(await response.json()).toEqual({ rates: null });
    expect(errorSpy).toHaveBeenCalledWith('[rates] all providers failed; returning { rates: null }');
  });

  it('does not log a null-rates failure when a snapshot is returned', async () => {
    vi.mocked(getMarketRates).mockResolvedValue(pmms());
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await GET(new NextRequest('http://localhost/api/rates'));
    expect((await response.json()).rates.rate30).toBe(7.21);
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
