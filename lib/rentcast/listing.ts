/**
 * Pure parsers for the flyer lookup. RentCast property records give taxes and
 * structure; the sale listing gives list price, HOA, and the listing agent.
 */

export const RENTCAST_SALE_LISTINGS_ENDPOINT = 'https://api.rentcast.io/v1/listings/sale';

export interface RentCastRecordDraft {
  bedrooms: number | null;
  bathrooms: number | null;
  squareFootage: number | null;
  yearBuilt: number | null;
  hoaMonthly: number | null;
  annualPropertyTax: number | null;
}

export interface RentCastListingDraft {
  listPrice: number | null;
  mlsNumber: string | null;
  hoaMonthly: number | null;
  status: string | null;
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
