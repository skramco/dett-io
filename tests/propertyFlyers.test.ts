import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAGE_COST_CENTS, PROPERTY_PAGE_LIFE_DAYS } from '../lib/lo/editorPlan';
import { mergeRefreshedFlyer, flyerNeedsRefresh } from '../lib/lo/flyerRefresh';
import {
  flyerGalleryPhotos,
  flyerPrintPhotos,
  FLYER_MAX_PHOTOS,
  flyerCalculatorInputs,
  flyerDraftFromSources,
  flyerFactLine,
  sanitizeFlyer,
  type FlyerData,
} from '../lib/lo/flyer';
import { FLYER_LOOKUPS_PER_DAY, lookupFlyerDraft, type FlyerLookupDeps } from '../lib/lo/flyerLookup';
import { agentNameMatches, agentSearchLocation, fetchRealtyApiAgent } from '../lib/realtyapi/agents';
import { extractRealtyApiPhotos } from '../lib/realtyapi/photos';
import { buildMarketUrl, buildSaleListingUrl, latestPropertyTax, parseRentCastMarket, parseRentCastRecord, parseRentCastSaleListing } from '../lib/rentcast/listing';

const root = path.join(__dirname, '..');

function flyer(overrides: Partial<FlyerData> = {}): FlyerData {
  const base = sanitizeFlyer({ address: '123 Main St, Austin, TX, 78701' });
  if (!base) throw new Error('fixture');
  return { ...base, ...overrides };
}

describe('flyer pricing and life', () => {
  it('costs $2 and lives 45 days in code and SQL', () => {
    expect(PAGE_COST_CENTS).toBe(200);
    expect(PROPERTY_PAGE_LIFE_DAYS).toBe(45);
    for (const file of ['lib/supabase/lo-flyers.sql', 'lib/supabase/lo-billing.sql', 'lib/supabase/schema.sql']) {
      const sql = readFileSync(path.join(root, file), 'utf8');
      expect(sql).toContain("INTERVAL '45 days', flyer_data");
      expect(sql).toContain('IF bal < 200 THEN');
      expect(sql).toContain("VALUES (target_id, -200, 'property_page', page_id)");
      expect(sql).not.toContain("INTERVAL '30 days');\n  INSERT INTO public.lo_credit_ledger");
    }
    const migration = readFileSync(path.join(root, 'lib/supabase/lo-flyers.sql'), 'utf8');
    expect(migration).toContain('DROP FUNCTION IF EXISTS lo_debit_property_page(UUID);');
    expect(migration).toContain('REVOKE ALL ON TABLE lo_flyer_lookups FROM PUBLIC, anon, authenticated');
  });
});

describe('sanitizeFlyer', () => {
  it('needs an address and drops unsafe values', () => {
    expect(sanitizeFlyer({ address: '' })).toBeNull();
    expect(sanitizeFlyer(null)).toBeNull();
    const clean = sanitizeFlyer({
      address: '  9 Elm Rd, Austin, TX 78701 ',
      listPrice: '$450,000',
      annualPropertyTax: -5,
      hoaMonthly: '125',
      downPaymentPercent: 150,
      photos: ['https://img.example.com/a.jpg', 'javascript:alert(1)', 'http://x.com/b.jpg', 'https://img.example.com/a.jpg'],
      photoSource: 'listing',
      realtor: { name: 'Pat Agent', email: 'not-an-email', phone: '512-555-0100', photoUrl: 'data:image/png;base64,AA' },
    });
    expect(clean).toMatchObject({
      address: '9 Elm Rd, Austin, TX 78701',
      listPrice: 450000,
      annualPropertyTax: null,
      hoaMonthly: 125,
      downPaymentPercent: null,
      photos: ['https://img.example.com/a.jpg'],
      photoSource: 'listing',
      realtor: { name: 'Pat Agent', email: null, phone: '512-555-0100', photoUrl: null },
    });
  });

  it('caps photos and clears the source when there are none', () => {
    const many = Array.from({ length: 80 }, (_, index) => `https://img.example.com/${index}.jpg`);
    expect(sanitizeFlyer({ address: '1 A St, B, TX 78701', photos: many })?.photos).toHaveLength(FLYER_MAX_PHOTOS);
    expect(sanitizeFlyer({ address: '1 A St, B, TX 78701', photoSource: 'listing' })?.photoSource).toBeNull();
    expect(sanitizeFlyer({ address: '1 A St, B, TX 78701', realtor: { name: '  ' } })?.realtor).toBeNull();
  });
});

describe('flyerCalculatorInputs', () => {
  it('maps listing numbers onto calculator keys in their units', () => {
    const inputs = flyerCalculatorInputs(
      flyer({ listPrice: 500000, annualPropertyTax: 6000, hoaMonthly: 85.5, insuranceAnnual: 2100, downPaymentPercent: 10 }),
    );
    expect(inputs).toEqual({
      homePrice: 500000,
      homeValue: 500000,
      downPaymentPercent: 10,
      downPayment: 50000,
      loanAmount: 450000,
      propertyTax: 6000,
      propertyTaxAnnual: 6000,
      propertyTaxRate: 1.2,
      homeInsurance: 2100,
      homeInsuranceAnnual: 2100,
      hoaFees: 85.5,
    });
  });

  it('defaults to 20% down and leaves out what is unknown', () => {
    expect(flyerCalculatorInputs(flyer({ listPrice: 400000 }))).toEqual({
      homePrice: 400000,
      homeValue: 400000,
      downPaymentPercent: 20,
      downPayment: 80000,
      loanAmount: 320000,
    });
    expect(flyerCalculatorInputs(flyer())).toEqual({});
  });

  it('uses keys the LO calculators actually read', () => {
    const keys = Object.keys(
      flyerCalculatorInputs(flyer({ listPrice: 1, annualPropertyTax: 1, hoaMonthly: 1, insuranceAnnual: 1 })),
    );
    const sources = ['affordability', 'down-payment', 'dti', 'fha', 'va', 'loan-timeline', 'pmi', 'rent-vs-buy', 'cash-out-refi']
      .map((slug) => readFileSync(path.join(root, `app/calculators/${slug}/page.tsx`), 'utf8'))
      .join('\n');
    for (const key of keys) expect(sources).toMatch(new RegExp(`\\b${key}:`));
  });

  it('prints a short fact line', () => {
    expect(flyerFactLine(flyer({ bedrooms: 3, bathrooms: 2.5, squareFootage: 1820, yearBuilt: 1998 }))).toEqual([
      '3 bd',
      '2.5 ba',
      '1,820 sq ft',
      'Built 1998',
    ]);
    expect(flyerFactLine(flyer({ bedrooms: 0 }))).toEqual(['Studio']);
  });
});

describe('RentCast flyer parsers', () => {
  it('reads the latest property tax year', () => {
    expect(latestPropertyTax({ '2022': { year: 2022, total: 5000 }, '2023': { year: 2023, total: 5400.456 } })).toBe(5400.46);
    expect(latestPropertyTax(null)).toBeNull();
  });

  it('parses a property record and an active sale listing', () => {
    expect(
      parseRentCastRecord([{ bedrooms: 3, bathrooms: 2, squareFootage: 1500, yearBuilt: 2001, hoa: { fee: 50 }, propertyTaxes: { '2024': { year: 2024, total: 4800 } } }]),
    ).toEqual({
      bedrooms: 3,
      bathrooms: 2,
      squareFootage: 1500,
      yearBuilt: 2001,
      hoaMonthly: 50,
      annualPropertyTax: 4800,
      propertyType: null,
      lotSize: null,
      stories: null,
      garageSpaces: null,
      pool: null,
    });
    expect(
      parseRentCastRecord([{ propertyType: 'Single Family', lotSize: 8000, features: { floorCount: 2, garageSpaces: 2, pool: true } }]),
    ).toMatchObject({ propertyType: 'Single Family', lotSize: 8000, stories: 2, garageSpaces: 2, pool: true });
    expect(parseRentCastRecord([])).toBeNull();

    const listing = parseRentCastSaleListing([
      { status: 'Inactive', price: 1 },
      { status: 'Active', price: 425000, mlsNumber: '2245187', daysOnMarket: 9, hoa: { fee: 120 }, listingAgent: { name: 'Pat Agent', phone: '5125550100', email: 'pat@example.com' }, listingOffice: { name: 'Hill Realty' } },
    ]);
    expect(listing).toEqual({
      listPrice: 425000,
      mlsNumber: '2245187',
      hoaMonthly: 120,
      status: 'Active',
      daysOnMarket: 9,
      propertyType: null,
      lotSize: null,
      agentName: 'Pat Agent',
      agentPhone: '5125550100',
      agentEmail: 'pat@example.com',
      officeName: 'Hill Realty',
    });
    expect(buildSaleListingUrl('1 A St, Austin, TX, 78701')).toBe(
      'https://api.rentcast.io/v1/listings/sale?address=1+A+St%2C+Austin%2C+TX%2C+78701&limit=5',
    );
  });

  it('parses ZIP market statistics', () => {
    expect(buildMarketUrl('78701')).toBe('https://api.rentcast.io/v1/markets?zipCode=78701&dataType=All&historyRange=1');
    expect(
      parseRentCastMarket({
        zipCode: '78701',
        saleData: { lastUpdatedDate: '2026-12-01T00:00:00.000Z', medianPrice: 550000, medianPricePerSquareFoot: 410, medianDaysOnMarket: 38, totalListings: 120 },
        rentalData: { medianRent: 2400 },
      }),
    ).toEqual({ zipCode: '78701', medianPrice: 550000, medianPricePerSqft: 410, medianDaysOnMarket: 38, totalListings: 120, medianRent: 2400, asOf: '2026-12-01' });
    expect(parseRentCastMarket({ zipCode: '78701', saleData: {}, rentalData: {} })).toBeNull();
    expect(parseRentCastMarket({ zipCode: 'abc', saleData: { medianPrice: 1 } })).toBeNull();
  });
});

describe('RealtyAPI photo extraction', () => {
  it('collects listing photos and skips agent and office images', () => {
    const body = {
      data: {
        primary_photo: { href: 'http://ap.rdcpix.com/abc-m123456s.jpg' },
        photos: [{ href: 'https://ap.rdcpix.com/def-m222s.jpg' }, { href: 'https://ap.rdcpix.com/abc-m123456s.jpg' }],
        advertisers: [{ photo: { href: 'https://ap.rdcpix.com/agent-m9s.jpg' } }],
        branding: [{ photo: 'https://ap.rdcpix.com/logo.jpg' }],
        href: 'https://www.realtor.com/realestateandhomes-detail/1-A-St',
      },
    };
    expect(extractRealtyApiPhotos(body)).toEqual([
      'https://ap.rdcpix.com/abc-m123456od-w1024_h768.jpg',
      'https://ap.rdcpix.com/def-m222od-w1024_h768.jpg',
    ]);
    expect(extractRealtyApiPhotos({ photos: Array.from({ length: 80 }, (_, i) => `https://x.com/photos/${i}.jpg`) })).toHaveLength(50);
    expect(extractRealtyApiPhotos(null)).toEqual([]);
  });
});

describe('lookupFlyerDraft', () => {
  function deps(overrides: Partial<FlyerLookupDeps> = {}): FlyerLookupDeps & { saved: number; fetched: number } {
    const state = { saved: 0, fetched: 0 };
    return Object.assign(state, {
      now: () => new Date('2026-12-02T00:00:00.000Z'),
      readCached: async () => null,
      countRecent: async () => 0,
      save: async () => {
        state.saved += 1;
      },
      fetchRecord: async () => {
        state.fetched += 1;
        return { bedrooms: 3, bathrooms: 2, squareFootage: 1500, yearBuilt: 2001, hoaMonthly: null, annualPropertyTax: 4800 };
      },
      fetchListing: async () => ({
        listPrice: 425000,
        mlsNumber: null,
        hoaMonthly: 40,
        status: 'Active',
        agentName: 'Pat Agent',
        agentPhone: null,
        agentEmail: null,
        officeName: 'Hill Realty',
      }),
      fetchPhotos: async () => ['https://img.example.com/1.jpg'],
      fetchAgent: async () => null,
      ...overrides,
    });
  }

  it('rejects an address it cannot normalize', async () => {
    const result = await lookupFlyerDraft({ profileId: 'p', address: 'nowhere' }, deps());
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it('builds a draft with the listing agent and saves it', async () => {
    const d = deps();
    const result = await lookupFlyerDraft({ profileId: 'p', address: '1 A St, Austin, TX 78701' }, d);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.draft).toMatchObject({
      listPrice: 425000,
      annualPropertyTax: 4800,
      hoaMonthly: 40,
      downPaymentPercent: 20,
      photos: ['https://img.example.com/1.jpg'],
      photoSource: 'listing',
      realtor: { name: 'Pat Agent', brokerage: 'Hill Realty' },
    });
    expect(d.saved).toBe(1);
  });

  it('serves the cache without spending a request and enforces the daily cap', async () => {
    const cached = flyer({ listPrice: 1, details: { propertyType: null, lotSize: 5000, stories: null, garageSpaces: null, pool: null, daysOnMarket: null } });
    const hit = deps({ readCached: async () => cached, countRecent: async () => 999 });
    expect(await lookupFlyerDraft({ profileId: 'p', address: '1 A St, Austin, TX 78701' }, hit)).toEqual({
      ok: true,
      draft: cached,
      cached: true,
    });
    expect(hit.fetched).toBe(0);

    const capped = deps({ countRecent: async () => FLYER_LOOKUPS_PER_DAY });
    expect(await lookupFlyerDraft({ profileId: 'p', address: '1 A St, Austin, TX 78701' }, capped)).toMatchObject({
      ok: false,
      status: 429,
    });
    expect(capped.fetched).toBe(0);
  });

  it('looks up again when a cached draft predates home details and ZIP stats', async () => {
    const d = deps({ readCached: async () => flyer({ listPrice: 1 }), fetchMarket: async () => ({ zipCode: '78701', medianPrice: 500000, medianPricePerSqft: null, medianDaysOnMarket: 30, totalListings: null, medianRent: null, asOf: null }) });
    const result = await lookupFlyerDraft({ profileId: 'p', address: '1 A St, Austin, TX 78701' }, d);
    expect(result).toMatchObject({ ok: true, cached: false, draft: { listPrice: 425000, market: { zipCode: '78701', medianPrice: 500000 } } });
  });

  it('does not cache an empty result', async () => {
    const d = deps({ fetchRecord: async () => null, fetchListing: async () => null, fetchPhotos: async () => [] });
    const result = await lookupFlyerDraft({ profileId: 'p', address: '1 A St, Austin, TX 78701' }, d);
    expect(result.ok).toBe(true);
    expect(d.saved).toBe(0);
  });

  it('prefers listing HOA over the record and leaves photos empty when none come back', () => {
    const draft = flyerDraftFromSources({
      address: '1 A St, Austin, TX, 78701',
      record: { bedrooms: null, bathrooms: null, squareFootage: null, yearBuilt: null, hoaMonthly: 99, annualPropertyTax: null },
      listing: null,
      photos: [],
    });
    expect(draft).toMatchObject({ hoaMonthly: 99, photos: [], photoSource: null, realtor: null });
  });
});

describe('RealtyAPI agent profile', () => {
  it('finds the matching agent, then prefers details for bio, brokerage and license', async () => {
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      const body = url.includes('/agent/search')
        ? {
            searchResults: [
              { fulfillment_id: '1', full_name: 'Sam Other', office: { name: 'X' } },
              { fulfillment_id: '725142', full_name: 'Pat Q. Agent', photo: { href: 'http://ap.rdcpix.com/pat.jpg' }, office: { name: 'Hill Realty' }, phones: [{ number: '512-555-0100', type: 'Office' }, { number: '512-555-0199', type: 'Mobile' }] },
            ],
          }
        : { data: { description: '<p>Twenty years in Austin.</p>', broker: { name: 'Hill Realty Group, LLC' }, licenses: [{ license_number: 'TX-0601234' }] } };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as unknown as typeof fetch;

    const agent = await fetchRealtyApiAgent({ name: 'Pat Agent', location: '78701' }, 'key', fetchImpl);
    expect(agent).toEqual({
      fulfillmentId: '725142',
      name: 'Pat Q. Agent',
      photoUrl: 'https://ap.rdcpix.com/pat.jpg',
      bio: 'Twenty years in Austin.',
      brokerage: 'Hill Realty Group, LLC',
      phone: '512-555-0199',
      email: null,
      license: 'TX-0601234',
    });
    expect(calls[0]).toContain('agentName=Pat+Agent');
    expect(calls[0]).toContain('location=78701');
    expect(calls[1]).toContain('fulfillmentId=725142');
  });

  it('returns null when no name matches and builds the location from the ZIP', async () => {
    const fetchImpl = (async () => new Response(JSON.stringify([{ full_name: 'Someone Else' }]), { status: 200 })) as unknown as typeof fetch;
    expect(await fetchRealtyApiAgent({ name: 'Pat Agent', location: '' }, 'key', fetchImpl)).toBeNull();
    expect(agentNameMatches('Pat Agent', 'Patricia Agent')).toBe(false);
    expect(agentSearchLocation('1 A St, Austin, TX, 78701')).toBe('78701');
  });

  it('puts the official brokerage, headshot and bio on the flyer draft', () => {
    const draft = flyerDraftFromSources({
      address: '1 A St, Austin, TX, 78701',
      record: null,
      listing: { listPrice: 1, hoaMonthly: null, agentName: 'Pat Agent', agentPhone: '5125550100', agentEmail: null, officeName: 'Hill Rlty' },
      photos: [],
      agent: { name: 'Pat Agent', photoUrl: 'https://img.example.com/pat.jpg', bio: 'Bio.', brokerage: 'Hill Realty Group', phone: '1', email: 'pat@example.com', license: 'TX1' },
    });
    expect(draft?.realtor).toEqual({
      name: 'Pat Agent',
      brokerage: 'Hill Realty Group',
      phone: '5125550100',
      email: 'pat@example.com',
      license: 'TX1',
      photoUrl: 'https://img.example.com/pat.jpg',
      bio: 'Bio.',
    });
  });
});

describe('printed flyer photos', () => {
  const photos = Array.from({ length: 14 }, (_, i) => `https://img.example.com/${i}.jpg`);

  it('uses the officer picks in photo order, at most three, or the first three', () => {
    expect(flyerPrintPhotos(flyer({ photos }))).toEqual(photos.slice(0, 3));
    const picked = sanitizeFlyer({ address: '123 Main St, Austin, TX, 78701', photos, printPhotos: [photos[9], photos[4], 'https://elsewhere.com/x.jpg', photos[7], photos[8]] });
    expect(picked?.printPhotos).toEqual([photos[9], photos[4], photos[7]]);
  });

  it('adds a page two gallery only when turned on, without page one photos', () => {
    expect(flyerGalleryPhotos(flyer({ photos }))).toEqual([]);
    const gallery = flyerGalleryPhotos(flyer({ photos, printPhotos: [photos[1]], printGallery: true }));
    expect(gallery).toHaveLength(9);
    expect(gallery).not.toContain(photos[1]);
    expect(gallery[0]).toBe(photos[0]);
  });
});

describe('refreshing existing flyers', () => {
  it('adds details and stats, keeps picks, and fills photos cut at the old cap', () => {
    const old = flyer({ photos: photos12(), photoSource: 'listing', printPhotos: [photos12()[2]] });
    expect(flyerNeedsRefresh(old)).toBe(true);
    const fresh = flyer({
      photos: [...photos12(), 'https://img.example.com/new.jpg'],
      market: { zipCode: '78701', medianPrice: 1, medianPricePerSqft: null, medianDaysOnMarket: null, totalListings: null, medianRent: null, asOf: null },
    });
    const merged = mergeRefreshedFlyer(old, fresh);
    expect(merged.market?.zipCode).toBe('78701');
    expect(merged.photos).toHaveLength(13);
    expect(merged.printPhotos).toEqual([photos12()[2]]);
    expect(flyerNeedsRefresh(merged)).toBe(false);
    const fewer = mergeRefreshedFlyer(flyer({ photos: photos12().slice(0, 5), photoSource: 'listing' }), fresh);
    expect(fewer.photos).toHaveLength(5);
  });
});

function photos12() {
  return Array.from({ length: 12 }, (_, i) => `https://img.example.com/p${i}.jpg`);
}

describe('editing a published flyer', () => {
  it('changes only the print picks and page 2, and refuses bad input', async () => {
    const { parseFlyerPrintOptions, withPrintOptions } = await import('../lib/lo/editFlyerPrint');
    expect(parseFlyerPrintOptions({ printPhotos: 'x', printGallery: true })).toBeNull();
    expect(parseFlyerPrintOptions({ printPhotos: [], printGallery: 'yes' })).toBeNull();
    const photos = photos12();
    const base = flyer({ photos, listPrice: 500000, headline: 'Keep me' });
    const next = withPrintOptions(base, { printPhotos: [photos[5], photos[1], 'https://evil.example/x.jpg', photos[9], photos[10]], printGallery: true, galleryPhotos: [photos[1], photos[3]] });
    expect(next).toMatchObject({ listPrice: 500000, headline: 'Keep me', photos, printPhotos: [photos[5], photos[1], photos[9]], printGallery: true, galleryPhotos: [photos[3]] });
    const route = readFileSync(path.join(root, 'app/api/lo/flyers/[pageId]/route.ts'), 'utf8');
    expect(route).toContain("blockWhileActing(session.user, 'flyer_print_edit')");
    expect(readFileSync(path.join(root, 'lib/lo/editFlyerPrint.ts'), 'utf8')).toContain(".eq('profile_id', profileId)");
  });
});

describe('photo roles on the printed flyer', () => {
  it('lets the officer pick the main photo and page 2 photos', async () => {
    const { photoRoles, roleAvailable, setPhotoRole } = await import('../lib/lo/flyerPhotoRoles');
    const photos = photos12();
    let choice = { printPhotos: [] as string[], printGallery: false, galleryPhotos: [] as string[] };
    expect(photoRoles(photos, choice).get(photos[0])).toBe('main');
    // A new main keeps the old main on page 1 and drops the last page 1 photo.
    choice = setPhotoRole(photos, choice, photos[6], 'main');
    expect(choice.printPhotos).toEqual([photos[6], photos[0], photos[1]]);
    expect(roleAvailable(photos, choice, photos[8], 'page1')).toBe(false);
    // Page 2 turns the gallery on and keeps only the picked photos.
    choice = setPhotoRole(photos, choice, photos[10], 'page2');
    expect(choice.printGallery).toBe(true);
    const roles = photoRoles(photos, choice);
    expect(roles.get(photos[10])).toBe('page2');
    expect([...roles.values()].filter((r) => r === 'page2')).toHaveLength(1);
    // Once page 2 is explicit, a page 1 photo moved there leaves page 1.
    choice = setPhotoRole(photos, choice, photos[1], 'page2');
    expect(choice.printPhotos).toEqual([photos[6], photos[0]]);
    const flyerWith = flyer({ photos, ...choice });
    expect(flyerGalleryPhotos(flyerWith)).not.toContain(photos[6]);
  });
});
