/** Hard cap on outbound RentCast property-record requests per UTC calendar month. */
export const RENTCAST_MONTHLY_REQUEST_CAP = 50;

/** Successful, not-found, and error rows are reused until this age. */
export const RENTCAST_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Property records only. AVM, value, rent-estimate, and listings endpoints
 * are not used.
 */
export const RENTCAST_PROPERTIES_ENDPOINT = 'https://api.rentcast.io/v1/properties';

export function rentcastMonthKey(now: Date): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function isRentCastCacheFresh(fetchedAt: string, now: Date): boolean {
  const parsed = Date.parse(fetchedAt);
  if (Number.isNaN(parsed)) return false;
  return now.getTime() - parsed < RENTCAST_CACHE_TTL_MS;
}
