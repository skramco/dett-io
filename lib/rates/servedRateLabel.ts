import {
  CALCULATOR_RATE_KEYS,
  RATE_SOURCE,
  RATES_AS_OF_LABEL,
  formatRateWeekLabel,
  type RateKey,
} from './defaultRates';
import type { MarketRates } from './types';

/**
 * Phrase used when the served rate is not a single PMMS series, or when the
 * provider is unknown. No source name — the week is the stored defaultRates week.
 */
export const GENERIC_MARKET_AVERAGE_LABEL = 'a recent national market average';

export interface ServedRateAttribution {
  /** Visible line, e.g. "Freddie Mac PMMS, week of November 25, 2026". */
  text: string;
  sourceText: string;
  /** "week of November 25, 2026" — never today's date. */
  weekLabel: string;
  attributesToPmms: boolean;
}

/**
 * 30-year and 15-year fixed defaults are PMMS series. FHA, VA, and 5/1 ARM
 * are not: PMMS does not publish FHA or VA, and recent rows leave pmms51 empty
 * (this provider does not read it).
 */
export function isPmmsSeriesKey(key: RateKey): boolean {
  return key === 'thirtyYearFixed' || key === 'fifteenYearFixed';
}

function liveSnapshotCovers(rates: MarketRates, rateKeys: readonly RateKey[]): boolean {
  return rateKeys.every((key) => {
    if (key === 'thirtyYearFixed') return Number.isFinite(rates.rate30);
    if (key === 'fifteenYearFixed') return rates.rate15 != null;
    return false;
  });
}

function line(sourceText: string, weekLabel: string, attributesToPmms: boolean): ServedRateAttribution {
  return {
    text: `${sourceText}, ${weekLabel}`,
    sourceText,
    weekLabel,
    attributesToPmms,
  };
}

function genericStoredWeek(): ServedRateAttribution {
  return line(GENERIC_MARKET_AVERAGE_LABEL, RATES_AS_OF_LABEL, false);
}

/**
 * Source and week for the rate a calculator is actually serving.
 *
 * Live PMMS uses the CSV week (`asOf`) and `sourceLabel`. Fallback uses the
 * stored week in defaultRates.ts. Today's date is never used. Mixed products
 * and unknown sources use a generic national-average phrase plus the stored week.
 * Pass `rateKeys: null` when the calculator's products are unknown.
 * An empty key list means the calculator has no rate inputs.
 */
export function servedRateAttribution(args: {
  rates: MarketRates | null;
  rateKeys: readonly RateKey[] | null;
}): ServedRateAttribution | null {
  const { rates, rateKeys } = args;
  if (rateKeys && rateKeys.length === 0) return null;

  const keys = rateKeys ?? [];
  const productsKnown = rateKeys !== null;
  const pmmsSeriesOnly = productsKnown && keys.length > 0 && keys.every(isPmmsSeriesKey);

  if (!pmmsSeriesOnly) return genericStoredWeek();

  if (!rates) {
    return line(RATE_SOURCE.shortName, RATES_AS_OF_LABEL, true);
  }

  if (rates.source === 'pmms' && liveSnapshotCovers(rates, keys)) {
    const sourceText = rates.sourceLabel.trim() || RATE_SOURCE.shortName;
    return line(sourceText, formatRateWeekLabel(rates.asOf), true);
  }

  const otherLabel = rates.sourceLabel.trim();
  if (rates.source !== 'pmms' && otherLabel && !/freddie mac pmms/i.test(otherLabel)) {
    return line(otherLabel, formatRateWeekLabel(rates.asOf), false);
  }

  return genericStoredWeek();
}

export function rateKeysForCalculator(calculatorSlug: string): readonly RateKey[] | null {
  if (!Object.prototype.hasOwnProperty.call(CALCULATOR_RATE_KEYS, calculatorSlug)) return null;
  return CALCULATOR_RATE_KEYS[calculatorSlug];
}
