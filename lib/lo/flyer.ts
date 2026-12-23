import { cleanSingleLine, type ShareInputs } from '@/lib/lo/share';

/**
 * A co-branded property flyer: one address, the listing numbers that prefill
 * the officer's calculators, listing photos, and the Realtor shown next to the
 * loan officer. Stored as JSON on lo_property_pages.flyer.
 */
export interface FlyerRealtor {
  name: string;
  brokerage: string | null;
  phone: string | null;
  email: string | null;
  license: string | null;
  photoUrl: string | null;
  /** Short bio, plain text. */
  bio: string | null;
}

/** Extra listing and record facts from RentCast. Not editable in the studio. */
export interface FlyerDetails {
  propertyType: string | null;
  lotSize: number | null;
  stories: number | null;
  garageSpaces: number | null;
  pool: boolean | null;
  daysOnMarket: number | null;
}

/** RentCast ZIP statistics, latest month. */
export interface FlyerMarket {
  zipCode: string;
  medianPrice: number | null;
  medianPricePerSqft: number | null;
  medianDaysOnMarket: number | null;
  totalListings: number | null;
  medianRent: number | null;
  /** YYYY-MM-DD */
  asOf: string | null;
}

export interface FlyerData {
  address: string;
  /** The listing's MLS number, shown on the page and in its URL. */
  mlsNumber: string | null;
  listPrice: number | null;
  annualPropertyTax: number | null;
  hoaMonthly: number | null;
  insuranceAnnual: number | null;
  downPaymentPercent: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  squareFootage: number | null;
  yearBuilt: number | null;
  headline: string | null;
  photos: string[];
  realtor: FlyerRealtor | null;
  /** Where the photos came from, for attribution on the page. */
  photoSource: 'listing' | 'upload' | null;
  details: FlyerDetails | null;
  market: FlyerMarket | null;
  /** Photos on the printed flyer's first page, main photo first. Empty means the first three. */
  printPhotos: string[];
  /** Adds a second printed page of photos. */
  printGallery: boolean;
  /** Page 2 photos the officer picked. Empty means the first photos not on page one. */
  galleryPhotos: string[];
}

export const FLYER_MAX_PHOTOS = 50;
/** Photos on the printed flyer's first page: one main and two on the side. */
export const FLYER_PRINT_PHOTOS = 3;
/** Photos on the optional second printed page (3 x 3). */
export const FLYER_GALLERY_PHOTOS = 9;
export const FLYER_DEFAULT_DOWN_PAYMENT_PERCENT = 20;
export const FLYER_REALTOR_BIO_MAX = 700;

/**
 * Confirmation the officer checks before publishing. The loan officer pays for
 * the whole flyer; Mark accepted the RESPA Section 8 risk of showing the
 * listing agent's block without an agent share (Dec 2026 compliance review).
 */
export const FLYER_RESPA_ATTESTATION =
  'I confirm the listing details are accurate and the listing brokerage allows this listing to be advertised. Nothing about this flyer is tied to referrals.';

export const FLYER_DATA_DISCLAIMER =
  'Listing details come from third-party sources and the loan officer. They are not verified and may change. Payment figures are estimates for illustration, not a loan offer or a commitment to lend.';

/** Sample flyers for demos carry an MLS number that starts with DEMO-. They are never indexed. */
export function isDemoFlyer(flyer: Pick<FlyerData, 'mlsNumber'>): boolean {
  return /^DEMO-/i.test(flyer.mlsNumber ?? '');
}

/** Badge on the main photo. A demo home is never shown as for sale. */
export function flyerSaleLabel(flyer: Pick<FlyerData, 'mlsNumber'>): string {
  return isDemoFlyer(flyer) ? 'SAMPLE, NOT FOR SALE' : 'FOR SALE';
}

const MLS_NUMBER = /^[A-Za-z0-9][A-Za-z0-9-]{0,23}$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE = /^[0-9+().\-\s]{7,24}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.replace(/[$,\s]/g, ''));
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function amount(value: unknown, max: number): number | null {
  const parsed = asNumber(value);
  if (parsed === null || parsed <= 0 || parsed > max) return null;
  return Math.round(parsed * 100) / 100;
}

function whole(value: unknown, min: number, max: number): number | null {
  const parsed = asNumber(value);
  if (parsed === null || parsed < min || parsed > max) return null;
  return Math.round(parsed);
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = cleanSingleLine(value, max);
  return cleaned || null;
}

/** https only, no credentials, no data or javascript URLs. */
export function safeImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > 1000) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function sanitizeRealtor(value: unknown): FlyerRealtor | null {
  if (!isRecord(value)) return null;
  const name = text(value.name, 80);
  if (!name) return null;
  const email = text(value.email, 120);
  const phone = text(value.phone, 24);
  return {
    name,
    brokerage: text(value.brokerage, 120),
    phone: phone && PHONE.test(phone) ? phone : null,
    email: email && EMAIL.test(email) ? email : null,
    license: text(value.license, 40),
    photoUrl: safeImageUrl(value.photoUrl),
    bio: text(value.bio, FLYER_REALTOR_BIO_MAX),
  };
}

function sanitizeDetails(value: unknown): FlyerDetails | null {
  if (!isRecord(value)) return null;
  const details: FlyerDetails = {
    propertyType: text(value.propertyType, 40),
    lotSize: amount(value.lotSize, 2_000_000_000),
    stories: whole(value.stories, 1, 200),
    garageSpaces: whole(value.garageSpaces, 0, 50),
    pool: typeof value.pool === 'boolean' ? value.pool : null,
    daysOnMarket: whole(value.daysOnMarket, 0, 10_000),
  };
  return Object.values(details).some((v) => v !== null) ? details : null;
}

function sanitizeMarket(value: unknown): FlyerMarket | null {
  if (!isRecord(value)) return null;
  const zipCode = typeof value.zipCode === 'string' && /^\d{5}$/.test(value.zipCode) ? value.zipCode : null;
  if (!zipCode) return null;
  const asOf = typeof value.asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.asOf) ? value.asOf : null;
  const market: FlyerMarket = {
    zipCode,
    medianPrice: amount(value.medianPrice, 1_000_000_000),
    medianPricePerSqft: amount(value.medianPricePerSqft, 100_000),
    medianDaysOnMarket: whole(value.medianDaysOnMarket, 0, 10_000),
    totalListings: whole(value.totalListings, 0, 1_000_000),
    medianRent: amount(value.medianRent, 1_000_000),
    asOf,
  };
  const any = [market.medianPrice, market.medianPricePerSqft, market.medianDaysOnMarket, market.medianRent].some((v) => v !== null);
  return any ? market : null;
}

/** Picks that are among the flyer's photos, in the order given (main first), without repeats. */
function sanitizePicks(value: unknown, photos: readonly string[], max: number, exclude: readonly string[] = []): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const raw of value) {
    const url = safeImageUrl(raw);
    if (url && photos.includes(url) && !exclude.includes(url) && !out.includes(url)) out.push(url);
    if (out.length >= max) break;
  }
  return out;
}

/** Page one photos, main first: the officer's picks, or the first three. */
export function flyerPrintPhotos(flyer: Pick<FlyerData, 'photos' | 'printPhotos'>): string[] {
  return flyer.printPhotos.length ? flyer.printPhotos : flyer.photos.slice(0, FLYER_PRINT_PHOTOS);
}

/** Page two photos when the gallery is on: the officer's picks, or the first photos not on page one. */
export function flyerGalleryPhotos(flyer: Pick<FlyerData, 'photos' | 'printPhotos' | 'printGallery' | 'galleryPhotos'>): string[] {
  if (!flyer.printGallery) return [];
  const first = new Set(flyerPrintPhotos(flyer));
  const pool = flyer.galleryPhotos.length ? flyer.galleryPhotos : flyer.photos;
  return pool.filter((photo) => !first.has(photo)).slice(0, FLYER_GALLERY_PHOTOS);
}

/** Accepts browser or stored input. Returns null when there is no usable address. */
export function sanitizeFlyer(value: unknown): FlyerData | null {
  if (!isRecord(value)) return null;
  const address = text(value.address, 160);
  if (!address || address.length < 5) return null;

  const photos: string[] = [];
  if (Array.isArray(value.photos)) {
    for (const raw of value.photos) {
      const url = safeImageUrl(raw);
      if (url && !photos.includes(url)) photos.push(url);
      if (photos.length >= FLYER_MAX_PHOTOS) break;
    }
  }

  const down = asNumber(value.downPaymentPercent);
  const photoSource = value.photoSource === 'listing' || value.photoSource === 'upload' ? value.photoSource : null;

  const mls = text(value.mlsNumber, 24);
  return {
    address,
    mlsNumber: mls && MLS_NUMBER.test(mls) ? mls : null,
    listPrice: amount(value.listPrice, 1_000_000_000),
    annualPropertyTax: amount(value.annualPropertyTax, 10_000_000),
    hoaMonthly: amount(value.hoaMonthly, 100_000),
    insuranceAnnual: amount(value.insuranceAnnual, 1_000_000),
    downPaymentPercent: down !== null && down >= 0 && down <= 100 ? Math.round(down * 100) / 100 : null,
    bedrooms: whole(value.bedrooms, 0, 50),
    bathrooms: amount(value.bathrooms, 50),
    squareFootage: amount(value.squareFootage, 5_000_000),
    yearBuilt: whole(value.yearBuilt, 1700, 2100),
    headline: text(value.headline, 120),
    photos,
    realtor: sanitizeRealtor(value.realtor),
    photoSource: photos.length > 0 ? photoSource : null,
    details: sanitizeDetails(value.details),
    market: sanitizeMarket(value.market),
    printPhotos: sanitizePicks(value.printPhotos, photos, FLYER_PRINT_PHOTOS),
    printGallery: value.printGallery === true,
    galleryPhotos: sanitizePicks(value.galleryPhotos, photos, FLYER_GALLERY_PHOTOS, sanitizePicks(value.printPhotos, photos, FLYER_PRINT_PHOTOS)),
  };
}

export function flyerToJson(flyer: FlyerData): { [key: string]: unknown } {
  return {
    ...flyer,
    realtor: flyer.realtor ? { ...flyer.realtor } : null,
    photos: [...flyer.photos],
    printPhotos: [...flyer.printPhotos],
    galleryPhotos: [...flyer.galleryPhotos],
    details: flyer.details ? { ...flyer.details } : null,
    market: flyer.market ? { ...flyer.market } : null,
  };
}

function round(value: number, places = 0): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/**
 * Calculator prefill. Each calculator keeps only the keys it knows, so one
 * map serves all of them. Units follow the calculators: propertyTax and
 * homeInsurance are annual dollars, propertyTaxRate is a percent of price,
 * and hoaFees is monthly.
 */
export function flyerCalculatorInputs(flyer: FlyerData): ShareInputs {
  const inputs: ShareInputs = {};
  const price = flyer.listPrice;
  if (price !== null) {
    inputs.homePrice = round(price);
    inputs.homeValue = round(price);
    const percent = flyer.downPaymentPercent ?? FLYER_DEFAULT_DOWN_PAYMENT_PERCENT;
    const down = round((price * percent) / 100);
    inputs.downPaymentPercent = percent;
    inputs.downPayment = down;
    inputs.loanAmount = round(price - down);
  }
  if (flyer.annualPropertyTax !== null) {
    const tax = round(flyer.annualPropertyTax);
    inputs.propertyTax = tax;
    inputs.propertyTaxAnnual = tax;
    if (price !== null && price > 0) inputs.propertyTaxRate = round((flyer.annualPropertyTax / price) * 100, 2);
  }
  if (flyer.insuranceAnnual !== null) {
    const insurance = round(flyer.insuranceAnnual);
    inputs.homeInsurance = insurance;
    inputs.homeInsuranceAnnual = insurance;
  }
  if (flyer.hoaMonthly !== null) inputs.hoaFees = round(flyer.hoaMonthly, 2);
  return inputs;
}

export function flyerFactLine(flyer: FlyerData): string[] {
  const parts: string[] = [];
  if (flyer.bedrooms === 0) parts.push('Studio');
  else if (flyer.bedrooms !== null) parts.push(`${flyer.bedrooms} bd`);
  if (flyer.bathrooms !== null) parts.push(`${flyer.bathrooms.toLocaleString('en-US', { maximumFractionDigits: 1 })} ba`);
  if (flyer.squareFootage !== null) parts.push(`${Math.round(flyer.squareFootage).toLocaleString('en-US')} sq ft`);
  if (flyer.yearBuilt !== null) parts.push(`Built ${flyer.yearBuilt}`);
  return parts;
}

export interface FlyerSourceRecord {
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

export interface FlyerSourceListing {
  listPrice: number | null;
  mlsNumber?: string | null;
  hoaMonthly: number | null;
  daysOnMarket?: number | null;
  propertyType?: string | null;
  lotSize?: number | null;
  agentName: string | null;
  agentPhone: string | null;
  agentEmail: string | null;
  officeName: string | null;
}

/** The listing agent's public profile (RealtyAPI / Realtor.com). */
export interface FlyerSourceAgent {
  name: string | null;
  photoUrl: string | null;
  bio: string | null;
  brokerage: string | null;
  phone: string | null;
  email: string | null;
  license: string | null;
}

/**
 * Agent profile over listing contact: the profile's brokerage is the
 * official name, and it adds the headshot, bio and license. Listing phone
 * and email stay first because they are the ones on this listing.
 */
export function realtorFromSources(listing: FlyerSourceListing | null, agent: FlyerSourceAgent | null): FlyerRealtor | null {
  const name = listing?.agentName ?? agent?.name ?? null;
  if (!name) return null;
  return {
    name,
    brokerage: agent?.brokerage ?? listing?.officeName ?? null,
    phone: listing?.agentPhone ?? agent?.phone ?? null,
    email: listing?.agentEmail ?? agent?.email ?? null,
    license: agent?.license ?? null,
    photoUrl: agent?.photoUrl ?? null,
    bio: agent?.bio ?? null,
  };
}

/**
 * Builds the editable draft the officer reviews before paying. Listing values
 * win over the property record; the listing agent prefills the Realtor block.
 */
export function flyerDraftFromSources(input: {
  address: string;
  record: FlyerSourceRecord | null;
  listing: FlyerSourceListing | null;
  photos: readonly string[];
  agent?: FlyerSourceAgent | null;
  market?: FlyerMarket | null;
}): FlyerData | null {
  const { record, listing } = input;
  return sanitizeFlyer({
    address: input.address,
    mlsNumber: listing?.mlsNumber ?? null,
    listPrice: listing?.listPrice ?? null,
    annualPropertyTax: record?.annualPropertyTax ?? null,
    hoaMonthly: listing?.hoaMonthly ?? record?.hoaMonthly ?? null,
    insuranceAnnual: null,
    downPaymentPercent: FLYER_DEFAULT_DOWN_PAYMENT_PERCENT,
    bedrooms: record?.bedrooms ?? null,
    bathrooms: record?.bathrooms ?? null,
    squareFootage: record?.squareFootage ?? null,
    yearBuilt: record?.yearBuilt ?? null,
    headline: null,
    photos: [...input.photos],
    photoSource: input.photos.length > 0 ? 'listing' : null,
    realtor: realtorFromSources(listing, input.agent ?? null),
    details: {
      propertyType: listing?.propertyType ?? record?.propertyType ?? null,
      lotSize: record?.lotSize ?? listing?.lotSize ?? null,
      stories: record?.stories ?? null,
      garageSpaces: record?.garageSpaces ?? null,
      pool: record?.pool ?? null,
      daysOnMarket: listing?.daysOnMarket ?? null,
    },
    market: input.market ?? null,
  });
}
