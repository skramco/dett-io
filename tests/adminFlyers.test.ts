import { describe, expect, it } from 'vitest';
import { buildAdminFlyerList, flyerPropertyKey, groupFlyersByOfficer } from '../lib/admin/flyers';
import { relativeTo } from '../components/admin/AdminFlyers';

const now = new Date('2026-12-19T12:00:00Z');
const lo1 = '11111111-1111-4111-8111-111111111111';
const lo2 = '22222222-2222-4222-8222-222222222222';
const page1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
const page2 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
const page3 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';

function flyer(address: string, realtor: string | null, mls = '2245187') {
  return {
    address,
    mlsNumber: mls,
    listPrice: 450000,
    photos: ['https://example.com/a.jpg'],
    realtor: realtor ? { name: realtor, brokerage: 'Acme Realty', phone: '555-0100', email: 'r@example.com' } : null,
  };
}

describe('admin flyer list', () => {
  const list = buildAdminFlyerList({
    now,
    profiles: [
      { id: lo1, slug: 'jane-doe', full_name: 'Jane Doe', published: true },
      { id: lo2, slug: 'sam-lee', full_name: 'Sam Lee', published: false },
    ],
    pages: [
      { id: page1, profile_id: lo1, published_at: '2026-11-10T09:00:00Z', expires_at: '2026-12-25T09:00:00Z', flyer: flyer('123 Main St, Austin, TX 78701', 'Pat Agent') },
      { id: page2, profile_id: lo2, published_at: '2026-12-01T15:30:00Z', expires_at: '2027-01-15T15:30:00Z', flyer: flyer('123 Main Street, Austin TX 78701', 'Pat Agent') },
      { id: page3, profile_id: lo1, published_at: '2026-10-01T09:00:00Z', expires_at: '2026-11-15T09:00:00Z', flyer: flyer('9 Oak Ave, Irvine, CA 92620', null, '77') },
    ],
    events: [
      { property_page_id: page1, source: 'qr', created_at: '2026-12-18T10:00:00Z' },
      { property_page_id: page1, source: null, created_at: '2026-11-20T10:00:00Z' },
      { property_page_id: page2, source: null, created_at: '2026-12-02T10:00:00Z' },
      { property_page_id: null, source: null, created_at: '2026-12-02T10:00:00Z' },
    ],
  });

  it('groups two officers promoting the same home, each with its own expiry', () => {
    expect(list.properties).toHaveLength(2);
    const [main, oak] = list.properties;
    expect(main.flyers.map((row) => row.loName)).toEqual(['Jane Doe', 'Sam Lee']);
    expect(main.flyers.map((row) => row.expiresAt)).toEqual(['2026-12-25T09:00:00Z', '2027-01-15T15:30:00Z']);
    expect(main.activeCount).toBe(2);
    expect(main.nextExpiry).toBe('2026-12-25T09:00:00Z');
    expect(main.realtors.map((realtor) => realtor.name)).toEqual(['Pat Agent']);
    expect(main.views).toBe(3);
    expect(main.flyers[1].loLive).toBe(false);
    expect(main.flyers[0].path).toMatch(/^\/lo\/jane-doe\/p\/.*aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1$/);
    expect(oak.activeCount).toBe(0);
    expect(oak.flyers[0].active).toBe(false);
  });

  it('counts views, QR scans and the last 7 days per flyer', () => {
    const row = list.properties[0].flyers[0];
    expect(row).toMatchObject({ views: 2, qrScans: 1, views7: 1, lastViewAt: '2026-12-18T10:00:00Z' });
    expect(list.totals).toEqual({ flyers: 3, active: 2, properties: 2, sharedProperties: 1, views: 3 });
  });

  it('keys homes by address, then MLS number', () => {
    expect(flyerPropertyKey('x', '123 Main St, Austin, TX 78701', null)).toBe(flyerPropertyKey('y', '123 main st austin tx 78701', 'other'));
    expect(flyerPropertyKey('x', 'somewhere', 'ML-1')).toBe('mls:ml-1');
    expect(flyerPropertyKey('x', null, null)).toBe('page:x');
  });

  it('says how long until or since a time', () => {
    expect(relativeTo('2026-12-22T16:00:00Z', now)).toBe('in 3d 4h');
    expect(relativeTo('2026-12-19T17:00:00Z', now)).toBe('in 5h');
    expect(relativeTo('2026-12-17T12:00:00Z', now)).toBe('2d 0h ago');
  });
});

describe('admin flyer list by loan officer', () => {
  const list = buildAdminFlyerList({
    now,
    profiles: [
      { id: lo1, slug: 'jane-doe', full_name: 'Jane Doe', published: true },
      { id: lo2, slug: 'sam-lee', full_name: 'Sam Lee', published: true },
    ],
    pages: [
      { id: page1, profile_id: lo1, published_at: '2026-11-10T09:00:00Z', expires_at: '2026-12-25T09:00:00Z', flyer: flyer('123 Main St, Austin, TX 78701', 'Pat Agent') },
      { id: page2, profile_id: lo2, published_at: '2026-12-01T15:30:00Z', expires_at: '2027-01-15T15:30:00Z', flyer: flyer('123 Main St, Austin, TX 78701', 'Pat Agent') },
      { id: page3, profile_id: lo1, published_at: '2026-10-01T09:00:00Z', expires_at: '2026-11-15T09:00:00Z', flyer: flyer('9 Oak Ave, Irvine, CA 92620', null, '77') },
    ],
    events: [{ property_page_id: page3, source: null, created_at: '2026-11-01T10:00:00Z' }],
  });

  it('lists each officer with their own homes, live first, and flags shared homes', () => {
    const officers = groupFlyersByOfficer(list.properties);
    expect(officers.map((officer) => officer.name)).toEqual(['Jane Doe', 'Sam Lee']);
    const [jane, sam] = officers;
    expect(jane.flyers.map((row) => [row.address, row.active, row.officersOnHome])).toEqual([
      ['123 Main St, Austin, TX 78701', true, 2],
      ['9 Oak Ave, Irvine, CA 92620', false, 1],
    ]);
    expect(jane).toMatchObject({ activeCount: 1, views: 1, nextExpiry: '2026-12-25T09:00:00Z' });
    expect(sam).toMatchObject({ activeCount: 1, views: 0, nextExpiry: '2027-01-15T15:30:00Z' });
  });
});
