/**
 * Pure parsers for the flyer lookup. RentCast property records give taxes and
 * structure; the sale listing gives list price, HOA, and the listing agent.
 */

export const RENTCAST_SALE_LISTINGS_ENDPOINT = 'https://api.rentcast.io/v1/listings/sale';
export const RENTCAST_MARKETS_ENDPOINT = 'https://api.rentcast.io/v1/markets';

export interface RentCastRecordDraft {
  bedrooms: number | null;
  bathrooms: number | null;
  squareFootage: number | null;
  yearBuilt: number | null;
  hoaMonthly: number | null;
  annualPropertyTax: number | null;
  propertyType?: string | null;
  lotSize?: number | null;
  stories?: number | null;
  garageSpaces?: number | null;
  pool?: boolean | null;
}

/** ZIP-level sale and rental statistics from GET /v1/markets. */
export interface RentCastMarketDraft {
  zipCode: string;
  medianPrice: number | null;
  medianPricePerSqft: number | null;
  medianDaysOnMarket: number | null;
  totalListings: number | null;
  medianRent: number | null;
  asOf: string | null;
}

export interface RentCastListingDraft {
  listPrice: number | null;
  mlsNumber: string | null;
  hoaMonthly: number | null;
  status: string | null;
  daysOnMarket?: number | null;
  propertyType?: string | null;
  lotSize?: number | null;
  agentName: string | null;
  agentPhone: string | null;
  agentEmail: string | null;
  officeName: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function positive(value: unknown): number | null {
  const parsed = num(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

function str(value: unknown, max = 120): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed || null;
}

function hoaFee(record: Record<string, unknown>): number | null {
  if (isRecord(record.hoa)) return positive(record.hoa.fee);
  return null;
}

/** propertyTaxes is keyed by year: { "2024": { year: 2024, total: 5400 } }. Latest year wins. */
export function latestPropertyTax(value: unknown): number | null {
  if (!isRecord(value)) return null;
  let best: { year: number; total: number } | null = null;
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry)) continue;
    const year = num(entry.year) ?? num(key);
    const total = positive(entry.total);
    if (year === null || total === null) continue;
    if (!best || year > best.year) best = { year, total };
  }
  return best ? Math.round(best.total * 100) / 100 : null;
}

export function parseRentCastRecord(body: unknown): RentCastRecordDraft | null {
  const first = Array.isArray(body) ? body[0] : body;
  if (!isRecord(first)) return null;
  return {
    bedrooms: num(first.bedrooms),
    bathrooms: positive(first.bathrooms),
    squareFootage: positive(first.squareFootage),
    yearBuilt: num(first.yearBuilt),
    hoaMonthly: hoaFee(first),
    annualPropertyTax: latestPropertyTax(first.propertyTaxes),
    ...recordFeatures(first),
  };
}

/** Prefers an Active listing when RentCast returns more than one. */
export function parseRentCastSaleListing(body: unknown): RentCastListingDraft | null {
  const rows = Array.isArray(body) ? body.filter(isRecord) : isRecord(body) ? [body] : [];
  if (rows.length === 0) return null;
  const listing = rows.find((row) => row.status === 'Active') ?? rows[0];
  const agent = isRecord(listing.listingAgent) ? listing.listingAgent : {};
  const office = isRecord(listing.listingOffice) ? listing.listingOffice : {};
  return {
    listPrice: positive(listing.price),
    mlsNumber: str(listing.mlsNumber, 24),
    hoaMonthly: hoaFee(listing),
    status: str(listing.status, 40),
    daysOnMarket: num(listing.daysOnMarket),
    propertyType: str(listing.propertyType, 40),
    lotSize: positive(listing.lotSize),
    agentName: str(agent.name, 80),
    agentPhone: str(agent.phone, 24),
    agentEmail: str(agent.email, 120),
    officeName: str(office.name, 120),
  };
}

export function buildSaleListingUrl(queryAddress: string): string {
  const url = new URL(RENTCAST_SALE_LISTINGS_ENDPOINT);
  url.searchParams.set('address', queryAddress);
  url.searchParams.set('limit', '5');
  return url.toString();
}

function recordFeatures(record: Record<string, unknown>) {
  const features = isRecord(record.features) ? record.features : {};
  const garage = num(features.garageSpaces);
  return {
    propertyType: str(record.propertyType, 40),
    lotSize: positive(record.lotSize),
    stories: positive(features.floorCount),
    garageSpaces: garage !== null ? garage : features.garage === false ? 0 : null,
    pool: typeof features.pool === 'boolean' ? features.pool : null,
  };
}

function isoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match ? match[1] : null;
}

/** Latest ZIP statistics. Null when RentCast has neither sale nor rental data. */
export function parseRentCastMarket(body: unknown): RentCastMarketDraft | null {
  if (!isRecord(body)) return null;
  const zipCode = typeof body.zipCode === 'string' && /^\d{5}$/.test(body.zipCode) ? body.zipCode : null;
  if (!zipCode) return null;
  const sale = isRecord(body.saleData) ? body.saleData : {};
  const rental = isRecord(body.rentalData) ? body.rentalData : {};
  const draft: RentCastMarketDraft = {
    zipCode,
    medianPrice: positive(sale.medianPrice),
    medianPricePerSqft: positive(sale.medianPricePerSquareFoot),
    medianDaysOnMarket: positive(sale.medianDaysOnMarket),
    totalListings: positive(sale.totalListings),
    medianRent: positive(rental.medianRent),
    asOf: isoDate(sale.lastUpdatedDate) ?? isoDate(rental.lastUpdatedDate),
  };
  const any = [draft.medianPrice, draft.medianPricePerSqft, draft.medianDaysOnMarket, draft.medianRent].some((v) => v !== null);
  return any ? draft : null;
}

/** Latest month only; the flyer does not chart history. */
export function buildMarketUrl(zipCode: string): string {
  const url = new URL(RENTCAST_MARKETS_ENDPOINT);
  url.searchParams.set('zipCode', zipCode);
  url.searchParams.set('dataType', 'All');
  url.searchParams.set('historyRange', '1');
  return url.toString();
}
