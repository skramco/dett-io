import { sanitizeFlyer } from '@/lib/lo/flyer';
import { loPropertyPagePath } from '@/lib/lo/publicUrls';
import { normalizeAddress } from '@/lib/rentcast/address';

/**
 * The admin's list of every property flyer. Several loan officers can promote
 * the same home, and each officer's flyer has its own 45-day clock, so the
 * list is one group per property with one row per officer's flyer.
 */

export interface AdminFlyerRealtor {
  name: string;
  brokerage: string | null;
  phone: string | null;
  email: string | null;
}

export interface AdminFlyerRow {
  id: string;
  profileId: string;
  loName: string | null;
  loSlug: string | null;
  /** False when the officer's page is unpublished, so the flyer does not open either. */
  loLive: boolean;
  path: string | null;
  publishedAt: string;
  expiresAt: string;
  active: boolean;
  realtor: AdminFlyerRealtor | null;
  views: number;
  qrScans: number;
  views7: number;
  lastViewAt: string | null;
}

export interface AdminFlyerProperty {
  key: string;
  address: string;
  mlsNumber: string | null;
  listPrice: number | null;
  photo: string | null;
  /** Each distinct listing agent named on this home's flyers. */
  realtors: AdminFlyerRealtor[];
  flyers: AdminFlyerRow[];
  activeCount: number;
  views: number;
  /** When the soonest live flyer for this home expires, or null when none is live. */
  nextExpiry: string | null;
  lastPublishedAt: string;
}

export interface AdminFlyerList {
  properties: AdminFlyerProperty[];
  totals: { flyers: number; active: number; properties: number; sharedProperties: number; views: number };
}

export interface AdminFlyerPageInput {
  id: string;
  profile_id: string;
  published_at: string;
  expires_at: string;
  flyer: unknown;
}

export interface AdminFlyerEventInput {
  property_page_id: string | null;
  source: string | null;
  created_at: string;
}

export interface AdminFlyerProfileInput {
  id: string;
  slug: string;
  full_name: string | null;
  published: boolean;
}

function clean(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** One key per home: the normalized street address, else the MLS number, else the flyer itself. */
export function flyerPropertyKey(id: string, address: string | null, mlsNumber: string | null): string {
  const normalized = address ? normalizeAddress(address) : null;
  if (normalized) return `addr:${normalized.key}`;
  if (mlsNumber && mlsNumber.trim()) return `mls:${clean(mlsNumber)}`;
  if (address && address.trim()) return `text:${clean(address)}`;
  return `page:${id}`;
}

/** Joins flyers, their officers and their view events into one group per property. Pure. */
export function buildAdminFlyerList(input: {
  pages: readonly AdminFlyerPageInput[];
  profiles: readonly AdminFlyerProfileInput[];
  events: readonly AdminFlyerEventInput[];
  now: Date;
}): AdminFlyerList {
  const nowMs = input.now.getTime();
  const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
  const profiles = new Map(input.profiles.map((profile) => [profile.id, profile]));

  const stats = new Map<string, { views: number; qr: number; views7: number; last: string | null }>();
  for (const event of input.events) {
    if (!event.property_page_id) continue;
    const entry = stats.get(event.property_page_id) ?? { views: 0, qr: 0, views7: 0, last: null };
    entry.views += 1;
    if (event.source === 'qr') entry.qr += 1;
    if (new Date(event.created_at).getTime() >= weekAgo) entry.views7 += 1;
    if (!entry.last || event.created_at > entry.last) entry.last = event.created_at;
    stats.set(event.property_page_id, entry);
  }

  const groups = new Map<string, AdminFlyerProperty>();
  for (const page of input.pages) {
    const data = page.flyer ? sanitizeFlyer(page.flyer) : null;
    const profile = profiles.get(page.profile_id);
    const stat = stats.get(page.id);
    const realtor = data?.realtor
      ? { name: data.realtor.name, brokerage: data.realtor.brokerage, phone: data.realtor.phone, email: data.realtor.email }
      : null;
    const row: AdminFlyerRow = {
      id: page.id,
      profileId: page.profile_id,
      loName: profile?.full_name ?? null,
      loSlug: profile?.slug ?? null,
      loLive: profile?.published === true,
      path: profile ? loPropertyPagePath(profile.slug, page.id, data) : null,
      publishedAt: page.published_at,
      expiresAt: page.expires_at,
      active: new Date(page.expires_at).getTime() > nowMs,
      realtor,
      views: stat?.views ?? 0,
      qrScans: stat?.qr ?? 0,
      views7: stat?.views7 ?? 0,
      lastViewAt: stat?.last ?? null,
    };

    const key = flyerPropertyKey(page.id, data?.address ?? null, data?.mlsNumber ?? null);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        address: data?.address ?? 'Property page (no address)',
        mlsNumber: data?.mlsNumber ?? null,
        listPrice: data?.listPrice ?? null,
        photo: data?.photos[0] ?? null,
        realtors: [],
        flyers: [],
        activeCount: 0,
        views: 0,
        nextExpiry: null,
        lastPublishedAt: page.published_at,
      };
      groups.set(key, group);
    }
    // The newest flyer's listing facts win; an older one only fills gaps.
    if (page.published_at >= group.lastPublishedAt) {
      group.lastPublishedAt = page.published_at;
      if (data) {
        group.address = data.address;
        group.listPrice = data.listPrice ?? group.listPrice;
        group.photo = data.photos[0] ?? group.photo;
      }
    }
    group.mlsNumber = group.mlsNumber ?? data?.mlsNumber ?? null;
    if (realtor && !group.realtors.some((known) => clean(known.name) === clean(realtor.name))) group.realtors.push(realtor);
    group.flyers.push(row);
    group.views += row.views;
    if (row.active) {
      group.activeCount += 1;
      if (!group.nextExpiry || row.expiresAt < group.nextExpiry) group.nextExpiry = row.expiresAt;
    }
  }

  const properties = [...groups.values()];
  for (const group of properties) {
    // Live flyers first, soonest to expire first; then expired, most recent first.
    group.flyers.sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.active ? a.expiresAt.localeCompare(b.expiresAt) : b.expiresAt.localeCompare(a.expiresAt);
    });
  }
  // Homes with a live flyer first, then newest flyer first.
  properties.sort((a, b) => {
    const liveA = a.activeCount > 0 ? 0 : 1;
    const liveB = b.activeCount > 0 ? 0 : 1;
    return liveA - liveB || b.lastPublishedAt.localeCompare(a.lastPublishedAt);
  });

  const flyers = properties.reduce((sum, group) => sum + group.flyers.length, 0);
  return {
    properties,
    totals: {
      flyers,
      active: properties.reduce((sum, group) => sum + group.activeCount, 0),
      properties: properties.length,
      sharedProperties: properties.filter((group) => new Set(group.flyers.map((row) => row.profileId)).size > 1).length,
      views: properties.reduce((sum, group) => sum + group.views, 0),
    },
  };
}

export interface AdminFlyerOfficerRow extends AdminFlyerRow {
  propertyKey: string;
  address: string;
  mlsNumber: string | null;
  photo: string | null;
  /** How many loan officers, this one included, have a flyer for the same home. */
  officersOnHome: number;
}

export interface AdminFlyerOfficer {
  profileId: string;
  name: string | null;
  slug: string | null;
  loLive: boolean;
  flyers: AdminFlyerOfficerRow[];
  activeCount: number;
  views: number;
  nextExpiry: string | null;
  lastPublishedAt: string;
}

/** The same flyers, pivoted to one group per loan officer. Pure. */
export function groupFlyersByOfficer(properties: readonly AdminFlyerProperty[]): AdminFlyerOfficer[] {
  const officers = new Map<string, AdminFlyerOfficer>();
  for (const property of properties) {
    const officersOnHome = new Set(property.flyers.map((row) => row.profileId)).size;
    for (const row of property.flyers) {
      let officer = officers.get(row.profileId);
      if (!officer) {
        officer = {
          profileId: row.profileId,
          name: row.loName,
          slug: row.loSlug,
          loLive: row.loLive,
          flyers: [],
          activeCount: 0,
          views: 0,
          nextExpiry: null,
          lastPublishedAt: row.publishedAt,
        };
        officers.set(row.profileId, officer);
      }
      officer.flyers.push({
        ...row,
        propertyKey: property.key,
        address: property.address,
        mlsNumber: property.mlsNumber,
        photo: property.photo,
        officersOnHome,
      });
      officer.views += row.views;
      if (row.publishedAt > officer.lastPublishedAt) officer.lastPublishedAt = row.publishedAt;
      if (row.active) {
        officer.activeCount += 1;
        if (!officer.nextExpiry || row.expiresAt < officer.nextExpiry) officer.nextExpiry = row.expiresAt;
      }
    }
  }
  const list = [...officers.values()];
  for (const officer of list) {
    officer.flyers.sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.active ? a.expiresAt.localeCompare(b.expiresAt) : b.expiresAt.localeCompare(a.expiresAt);
    });
  }
  // Officers with the most live flyers first, then by name.
  list.sort((a, b) => b.activeCount - a.activeCount || (a.name ?? '').localeCompare(b.name ?? ''));
  return list;
}
