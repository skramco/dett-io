import type { PublicLoProfile } from '@/lib/lo/display';
import { flyerFactLine, type FlyerData } from '@/lib/lo/flyer';

/**
 * Search text and structured data for a live property flyer. Titles lead
 * with the address and MLS number, the two things people type to find a
 * listing.
 */

function money(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function flyerSeoTitle(flyer: FlyerData): string {
  const parts = [flyer.address];
  if (flyer.mlsNumber) parts.push(`MLS #${flyer.mlsNumber}`);
  if (flyer.listPrice !== null) parts.push(money(flyer.listPrice));
  return parts.join(' | ');
}

export function flyerSeoDescription(flyer: FlyerData, profile: Pick<PublicLoProfile, 'fullName'>): string {
  const facts = flyerFactLine(flyer).join(', ');
  const listed = flyer.listPrice !== null ? ` listed at ${money(flyer.listPrice)}` : '';
  const mls = flyer.mlsNumber ? ` (MLS #${flyer.mlsNumber})` : '';
  const lead = `Home for sale at ${flyer.address}${listed}${mls}.`;
  const factLine = facts ? ` ${facts}.` : '';
  return `${lead}${factLine} Estimate the monthly payment and talk with ${profile.fullName}. Estimates only, not a loan offer.`;
}

/** Splits "123 Main St, Austin, TX 78701" into schema.org PostalAddress parts when it can. */
export function postalAddress(address: string): Record<string, string> {
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean);
  const stateZip = /^([A-Za-z]{2})(?:\s+(\d{5}(?:-\d{4})?))?$/;
  const last = parts.at(-1) ?? '';
  let region: string | null = null;
  let zip: string | null = null;
  let rest = parts;
  const both = stateZip.exec(last);
  if (both && parts.length >= 3) {
    region = both[1].toUpperCase();
    zip = both[2] ?? null;
    rest = parts.slice(0, -1);
  } else if (/^\d{5}(?:-\d{4})?$/.test(last) && parts.length >= 4 && /^[A-Za-z]{2}$/.test(parts.at(-2) ?? '')) {
    // "123 Main St, Austin, TX, 78701"
    zip = last;
    region = parts.at(-2)!.toUpperCase();
    rest = parts.slice(0, -2);
  }
  if (!region || rest.length < 2) return { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'US' };
  const out: Record<string, string> = {
    '@type': 'PostalAddress',
    streetAddress: rest.slice(0, -1).join(', '),
    addressLocality: rest.at(-1)!,
    addressRegion: region,
    addressCountry: 'US',
  };
  if (zip) out.postalCode = zip;
  return out;
}

export function flyerJsonLd(input: {
  flyer: FlyerData;
  profile: Pick<PublicLoProfile, 'fullName'>;
  url: string;
  publishedAt?: string | null;
  expiresAt: string;
}): Record<string, unknown> {
  const { flyer, profile, url } = input;
  const home: Record<string, unknown> = {
    '@type': 'SingleFamilyResidence',
    name: flyer.address,
    address: postalAddress(flyer.address),
  };
  if (flyer.bedrooms !== null) home.numberOfBedrooms = flyer.bedrooms;
  if (flyer.bathrooms !== null) home.numberOfBathroomsTotal = flyer.bathrooms;
  if (flyer.squareFootage !== null) {
    home.floorSize = { '@type': 'QuantitativeValue', value: Math.round(flyer.squareFootage), unitCode: 'FTK' };
  }
  if (flyer.yearBuilt !== null) home.yearBuilt = flyer.yearBuilt;
  if (flyer.photos.length) home.image = flyer.photos.slice(0, 6);

  const listing: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: flyerSeoTitle(flyer),
    description: flyerSeoDescription(flyer, profile),
    url,
    about: home,
    expires: input.expiresAt,
  };
  if (flyer.mlsNumber) listing.identifier = { '@type': 'PropertyValue', propertyID: 'MLS', value: flyer.mlsNumber };
  if (flyer.photos[0]) listing.image = flyer.photos[0];
  if (flyer.listPrice !== null) {
    listing.offers = {
      '@type': 'Offer',
      price: flyer.listPrice,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      ...(flyer.realtor
        ? {
            offeredBy: {
              '@type': 'RealEstateAgent',
              name: flyer.realtor.name,
              ...(flyer.realtor.brokerage ? { parentOrganization: { '@type': 'Organization', name: flyer.realtor.brokerage } } : {}),
            },
          }
        : {}),
    };
  }
  return listing;
}

/** JSON for a <script type="application/ld+json">, safe to inline in HTML. */
export function inlineJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
