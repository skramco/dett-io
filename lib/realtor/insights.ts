import { sanitizeFlyer } from '@/lib/lo/flyer';
import { loPageUrl, loPropertyPageUrl } from '@/lib/lo/publicUrls';
import type { Json } from '@/lib/supabase/types';

/**
 * Read-only listing insights for a listing agent: their listings that loan
 * officers have made flyers for, who made each flyer, and how often each
 * flyer was viewed. Built from realtor_listing_flyers rows.
 *
 * Nothing here identifies a buyer. Views are counts only.
 */

export interface RealtorFlyerRow {
  page_id: string;
  published_at: string;
  expires_at: string;
  flyer: Json;
  lo_slug: string;
  lo_name: string | null;
  lo_company: string | null;
  lo_nmls_id: string | null;
  lo_photo_url: string | null;
  lo_published: boolean;
  views: number | string;
  qr_views: number | string;
  views_30d: number | string;
  last_view_at: string | null;
}

export interface RealtorLoanOfficer {
  slug: string;
  name: string;
  company: string | null;
  nmlsId: string | null;
  photoUrl: string | null;
  /** Public page, when the officer's page is published. */
  pageUrl: string | null;
}

export interface RealtorPromotion {
  pageId: string;
  officer: RealtorLoanOfficer;
  live: boolean;
  /** The public flyer, while it is live and the officer's page is published. */
  flyerUrl: string | null;
  publishedAt: string;
  expiresAt: string;
  views: number;
  qrViews: number;
  views30d: number;
  lastViewAt: string | null;
}

export interface RealtorListing {
  key: string;
  address: string;
  mlsNumber: string | null;
  listPrice: number | null;
  photoUrl: string | null;
  views: number;
  views30d: number;
  liveFlyers: number;
  /** Most viewed first. */
  promotions: RealtorPromotion[];
}

export interface RealtorOfficerTotal {
  officer: RealtorLoanOfficer;
  listings: number;
  flyers: number;
  views: number;
  views30d: number;
}

export interface RealtorInsights {
  agentName: string | null;
  listings: RealtorListing[];
  /** Officers ranked by views across your listings. */
  officers: RealtorOfficerTotal[];
  totals: { listings: number; officers: number; liveFlyers: number; views: number; views30d: number; qrViews: number };
}

function count(value: number | string): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

/** One listing per MLS number, or per address when there is none. */
export function listingKey(address: string, mlsNumber: string | null): string {
  if (mlsNumber) return `mls:${mlsNumber.trim().toUpperCase()}`;
  return `addr:${address
    .toLowerCase()
    .replace(/[.,#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()}`;
}

function officerOf(row: RealtorFlyerRow): RealtorLoanOfficer {
  return {
    slug: row.lo_slug,
    name: row.lo_name?.trim() || 'A loan officer',
    company: row.lo_company?.trim() || null,
    nmlsId: row.lo_nmls_id?.trim() || null,
    photoUrl: row.lo_photo_url,
    pageUrl: row.lo_published ? loPageUrl(row.lo_slug) : null,
  };
}

function byViews<T extends { views: number; views30d: number }>(a: T, b: T): number {
  return b.views - a.views || b.views30d - a.views30d;
}

export function buildRealtorInsights(rows: readonly RealtorFlyerRow[], now: Date): RealtorInsights {
  const listings = new Map<string, RealtorListing>();
  const officers = new Map<string, RealtorOfficerTotal & { listingKeys: Set<string> }>();
  let agentName: string | null = null;
  let qrViews = 0;

  for (const row of rows) {
    const flyer = sanitizeFlyer(row.flyer);
    if (!flyer) continue;
    agentName ??= flyer.realtor?.name ?? null;
    const key = listingKey(flyer.address, flyer.mlsNumber);
    const officer = officerOf(row);
    const live = Date.parse(row.expires_at) > now.getTime();
    const promotion: RealtorPromotion = {
      pageId: row.page_id,
      officer,
      live,
      flyerUrl: live && row.lo_published ? loPropertyPageUrl(row.lo_slug, row.page_id, flyer) : null,
      publishedAt: row.published_at,
      expiresAt: row.expires_at,
      views: count(row.views),
      qrViews: count(row.qr_views),
      views30d: count(row.views_30d),
      lastViewAt: row.last_view_at,
    };
    qrViews += promotion.qrViews;

    let listing = listings.get(key);
    if (!listing) {
      listing = {
        key,
        address: flyer.address,
        mlsNumber: flyer.mlsNumber,
        listPrice: flyer.listPrice,
        photoUrl: flyer.photos[0] ?? null,
        views: 0,
        views30d: 0,
        liveFlyers: 0,
        promotions: [],
      };
      listings.set(key, listing);
    }
    // Rows arrive newest first, so the first flyer sets the price and photo; fill gaps from older ones.
    listing.listPrice ??= flyer.listPrice;
    listing.photoUrl ??= flyer.photos[0] ?? null;
    listing.views += promotion.views;
    listing.views30d += promotion.views30d;
    if (live) listing.liveFlyers += 1;
    listing.promotions.push(promotion);

    let total = officers.get(officer.slug);
    if (!total) {
      total = { officer, listings: 0, flyers: 0, views: 0, views30d: 0, listingKeys: new Set() };
      officers.set(officer.slug, total);
    }
    total.flyers += 1;
    total.views += promotion.views;
    total.views30d += promotion.views30d;
    total.listingKeys.add(key);
  }

  const listingList = [...listings.values()];
  for (const listing of listingList) listing.promotions.sort(byViews);
  listingList.sort((a, b) => b.liveFlyers - a.liveFlyers || byViews(a, b) || a.address.localeCompare(b.address));

  const officerList: RealtorOfficerTotal[] = [...officers.values()]
    .map(({ listingKeys, ...rest }) => ({ ...rest, listings: listingKeys.size }))
    .sort((a, b) => byViews(a, b) || b.flyers - a.flyers || a.officer.name.localeCompare(b.officer.name));

  return {
    agentName,
    listings: listingList,
    officers: officerList,
    totals: {
      listings: listingList.length,
      officers: officerList.length,
      liveFlyers: listingList.reduce((sum, listing) => sum + listing.liveFlyers, 0),
      views: listingList.reduce((sum, listing) => sum + listing.views, 0),
      views30d: listingList.reduce((sum, listing) => sum + listing.views30d, 0),
      qrViews,
    },
  };
}
