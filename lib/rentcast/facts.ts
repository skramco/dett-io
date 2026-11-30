import { formatCurrency, formatNumber } from '@/lib/format';

export interface PropertyFacts {
  bedrooms: number | null;
  bathrooms: number | null;
  squareFootage: number | null;
  lotSize: number | null;
  yearBuilt: number | null;
  hoaFeeMonthly: number | null;
  lastSaleDate: string | null;
  lastSalePrice: number | null;
}

export interface PropertyFactItem {
  id: 'beds' | 'baths' | 'sqft' | 'lot' | 'yearBuilt' | 'hoa' | 'lastSale';
  label: string;
  value: string;
}

export const PROPERTY_FACTS_DISCLAIMER =
  'Informational property facts from RentCast. Not verified by Dett.io or the loan officer, and not a valuation or appraisal.';

export const PROPERTY_FACTS_PAGE_TITLE = 'Property facts';

export const PROPERTY_FACTS_PAGE_INTRO = 'Informational property facts for one address.';

export const PROPERTY_FACTS_EMPTY_MESSAGE = 'RentCast has no property facts for this address.';

export const PROPERTY_FACTS_ADDRESS_LABEL = 'Property address';

export const PROPERTY_FACTS_SUBMIT_LABEL = 'Show facts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function wholeNumber(value: unknown, min: number, max: number): number | null {
  const parsed = asNumber(value);
  if (parsed === null || parsed < min || parsed > max) return null;
  if (Math.abs(parsed - Math.round(parsed)) > 1e-6) return null;
  return Math.round(parsed);
}

function positiveAmount(value: unknown, max: number): number | null {
  const parsed = asNumber(value);
  if (parsed === null || parsed <= 0 || parsed > max) return null;
  return Math.round(parsed * 100) / 100;
}

function readHoaFee(record: Record<string, unknown>): number | null {
  if (isRecord(record.hoa)) {
    const nested = positiveAmount(record.hoa.fee, 100_000);
    if (nested !== null) return nested;
  }
  return positiveAmount(record.hoaFeeMonthly, 100_000);
}

function readSaleDate(value: unknown, now: Date): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  if (year < 1700 || year > now.getUTCFullYear() + 1) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/** Map a RentCast property record, or a stored facts object, down to the fields we show. */
export function propertyFactsFromUnknown(input: unknown, now = new Date()): PropertyFacts {
  const record = isRecord(input) ? input : {};
  return {
    bedrooms: wholeNumber(record.bedrooms, 0, 50),
    bathrooms: positiveAmount(record.bathrooms, 50),
    squareFootage: positiveAmount(record.squareFootage, 5_000_000),
    lotSize: positiveAmount(record.lotSize, 2_000_000_000),
    yearBuilt: wholeNumber(record.yearBuilt, 1700, now.getUTCFullYear() + 1),
    hoaFeeMonthly: readHoaFee(record),
    lastSaleDate: readSaleDate(record.lastSaleDate, now),
    lastSalePrice: positiveAmount(record.lastSalePrice, 1_000_000_000),
  };
}

export function propertyFactsToJson(facts: PropertyFacts): { [key: string]: number | string | null } {
  return {
    bedrooms: facts.bedrooms,
    bathrooms: facts.bathrooms,
    squareFootage: facts.squareFootage,
    lotSize: facts.lotSize,
    yearBuilt: facts.yearBuilt,
    hoaFeeMonthly: facts.hoaFeeMonthly,
    lastSaleDate: facts.lastSaleDate,
    lastSalePrice: facts.lastSalePrice,
  };
}

function formatFactCurrency(value: number): string {
  const cents = Math.round(value * 100) % 100;
  return formatCurrency(value, cents === 0 ? 0 : 2);
}

function formatSaleDate(isoDate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const parsed = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

function formatCount(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function formatLastSale(facts: PropertyFacts): string | null {
  const date = facts.lastSaleDate ? formatSaleDate(facts.lastSaleDate) : null;
  const price = facts.lastSalePrice !== null ? formatCurrency(facts.lastSalePrice) : null;
  if (date && price) return `${price} on ${date}`;
  return price ?? date;
}

/** Fields that are present. Zero is omitted, except bedrooms 0, which is a studio. */
export function listPropertyFactItems(facts: PropertyFacts | null): PropertyFactItem[] {
  if (!facts) return [];
  const items: PropertyFactItem[] = [];

  if (facts.bedrooms === 0) {
    items.push({ id: 'beds', label: 'Beds', value: 'Studio' });
  } else if (facts.bedrooms !== null) {
    items.push({ id: 'beds', label: 'Beds', value: String(facts.bedrooms) });
  }

  if (facts.bathrooms !== null && facts.bathrooms > 0) {
    items.push({ id: 'baths', label: 'Baths', value: formatCount(facts.bathrooms) });
  }
  if (facts.squareFootage !== null && facts.squareFootage > 0) {
    items.push({ id: 'sqft', label: 'Sq ft', value: formatNumber(facts.squareFootage) });
  }
  if (facts.lotSize !== null && facts.lotSize > 0) {
    items.push({ id: 'lot', label: 'Lot sq ft', value: formatNumber(facts.lotSize) });
  }
  if (facts.yearBuilt !== null) {
    items.push({ id: 'yearBuilt', label: 'Year built', value: String(facts.yearBuilt) });
  }
  if (facts.hoaFeeMonthly !== null && facts.hoaFeeMonthly > 0) {
    items.push({ id: 'hoa', label: 'HOA / mo', value: formatFactCurrency(facts.hoaFeeMonthly) });
  }

  const lastSale = formatLastSale(facts);
  if (lastSale) items.push({ id: 'lastSale', label: 'Last sale', value: lastSale });

  return items;
}

export function displayablePropertyFacts(facts: PropertyFacts | null): PropertyFacts | null {
  if (!facts || listPropertyFactItems(facts).length === 0) return null;
  return facts;
}
