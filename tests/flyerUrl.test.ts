import { describe, expect, it } from 'vitest';
import { sanitizeFlyer } from '@/lib/lo/flyer';
import { flyerJsonLd, flyerSeoDescription, flyerSeoTitle, inlineJsonLd, postalAddress } from '@/lib/lo/flyerSeo';
import { flyerIdFromSegment, flyerPathSegment, flyerUrlSlug } from '@/lib/lo/flyerUrl';
import { parseRentCastSaleListing } from '@/lib/rentcast/listing';
import { loPropertyPagePath, loPropertyPageUrl } from '@/lib/lo/publicUrls';

const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

describe('flyer URLs', () => {
  it('puts the address and MLS number before the id', () => {
    expect(flyerUrlSlug({ address: '123 Main St, Austin, TX 78701', mlsNumber: '2245187' })).toBe(
      '123-main-st-austin-tx-78701-mls-2245187',
    );
    expect(flyerPathSegment(ID, { address: '9 Elm Rd #4, Austin, TX 78701' })).toBe(`9-elm-rd-4-austin-tx-78701-${ID}`);
    expect(loPropertyPageUrl('jane-doe', ID, { address: '1 A St, B, TX 78701', mlsNumber: 'ACT-55' })).toBe(
      `https://dett.io/lo/jane-doe/p/1-a-st-b-tx-78701-mls-act-55-${ID}`,
    );
    expect(loPropertyPagePath('jane-doe', ID)).toBe(`/lo/jane-doe/p/${ID}`);
  });

  it('keeps accents and long addresses readable', () => {
    expect(flyerUrlSlug({ address: '5 Peñasco Ct, Santa Fé, NM 87501' })).toBe('5-penasco-ct-santa-fe-nm-87501');
    const long = flyerUrlSlug({ address: `${'Very Long Street Name '.repeat(10)}, Austin, TX 78701` });
    expect(long.length).toBeLessThanOrEqual(90);
    expect(long.endsWith('-')).toBe(false);
  });

  it('reads the id back from new and old links', () => {
    expect(flyerIdFromSegment(ID)).toBe(ID);
    expect(flyerIdFromSegment(ID.toUpperCase())).toBe(ID);
    expect(flyerIdFromSegment(`123-main-st-mls-1-${ID}`)).toBe(ID);
    expect(flyerIdFromSegment(`wrong-slug-${ID}`)).toBe(ID);
    expect(flyerIdFromSegment(`x${ID}`)).toBeNull();
    expect(flyerIdFromSegment('123-main-st')).toBeNull();
    expect(flyerIdFromSegment('%E0%A4%A')).toBeNull();
  });
});

describe('flyer MLS number', () => {
  it('comes from the RentCast listing and is cleaned', () => {
    expect(parseRentCastSaleListing([{ status: 'Active', price: 400000, mlsNumber: '2245187' }])?.mlsNumber).toBe('2245187');
    expect(sanitizeFlyer({ address: '1 A St, B, TX 78701', mlsNumber: ' 2245187 ' })?.mlsNumber).toBe('2245187');
    expect(sanitizeFlyer({ address: '1 A St, B, TX 78701', mlsNumber: '<script>' })?.mlsNumber).toBeNull();
    expect(sanitizeFlyer({ address: '1 A St, B, TX 78701' })?.mlsNumber).toBeNull();
  });
});

describe('flyer search text', () => {
  const flyer = sanitizeFlyer({
    address: '123 Main St, Austin, TX 78701',
    mlsNumber: '2245187',
    listPrice: 585000,
    bedrooms: 3,
    bathrooms: 2,
    squareFootage: 1850,
    photos: ['https://img.example.com/1.jpg'],
    realtor: { name: 'Sam Agent', brokerage: 'Lone Star Realty' },
  })!;

  it('leads the title with the address and MLS number', () => {
    expect(flyerSeoTitle(flyer)).toBe('123 Main St, Austin, TX 78701 | MLS #2245187 | $585,000');
    expect(flyerSeoDescription(flyer, { fullName: 'Jane Doe' })).toContain('Home for sale at 123 Main St, Austin, TX 78701 listed at $585,000 (MLS #2245187). 3 bd, 2 ba, 1,850 sq ft.');
  });

  it('splits US addresses for structured data', () => {
    expect(postalAddress('123 Main St, Austin, TX 78701')).toMatchObject({
      streetAddress: '123 Main St',
      addressLocality: 'Austin',
      addressRegion: 'TX',
      postalCode: '78701',
    });
    expect(postalAddress('9 Elm Rd, Unit 4, Austin, TX, 78701')).toMatchObject({
      streetAddress: '9 Elm Rd, Unit 4',
      addressLocality: 'Austin',
      postalCode: '78701',
    });
    expect(postalAddress('somewhere')).toEqual({ '@type': 'PostalAddress', streetAddress: 'somewhere', addressCountry: 'US' });
  });

  it('builds a RealEstateListing that is safe to inline', () => {
    const data = flyerJsonLd({ flyer, profile: { fullName: 'Jane Doe' }, url: 'https://dett.io/x', expiresAt: '2027-01-31T00:00:00Z' });
    expect(data['@type']).toBe('RealEstateListing');
    expect(data.identifier).toEqual({ '@type': 'PropertyValue', propertyID: 'MLS', value: '2245187' });
    expect(data.offers).toMatchObject({ price: 585000, priceCurrency: 'USD', offeredBy: { name: 'Sam Agent' } });
    expect(inlineJsonLd({ a: '</script><b>' })).not.toContain('<');
  });
});
