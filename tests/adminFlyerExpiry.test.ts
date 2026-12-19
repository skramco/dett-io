import { describe, expect, it } from 'vitest';
import { parseFlyerExpiryChange, planFlyerExpiry } from '../lib/admin/flyerExpiry';

const now = new Date('2026-12-19T12:00:00Z');
const publishedAt = '2026-11-10T09:00:00Z';

describe('admin flyer expiry', () => {
  it('parses days or an end date, nothing else', () => {
    expect(parseFlyerExpiryChange({ add_days: 15 })).toEqual({ kind: 'add', days: 15 });
    expect(parseFlyerExpiryChange({ add_days: '30' })).toEqual({ kind: 'add', days: 30 });
    expect(parseFlyerExpiryChange({ add_days: 0 })).toBeNull();
    expect(parseFlyerExpiryChange({ add_days: 366 })).toBeNull();
    expect(parseFlyerExpiryChange({ add_days: 2.5 })).toBeNull();
    expect(parseFlyerExpiryChange({ until: '2027-02-01T05:59:00.000Z' })).toEqual({ kind: 'until', at: '2027-02-01T05:59:00.000Z' });
    expect(parseFlyerExpiryChange({ until: 'soon' })).toBeNull();
    expect(parseFlyerExpiryChange({})).toBeNull();
  });

  it('adds days to a live flyer from its current expiry', () => {
    expect(planFlyerExpiry({ change: { kind: 'add', days: 15 }, expiresAt: '2026-12-25T09:00:00Z', publishedAt, now })).toEqual({
      ok: true,
      expiresAt: '2027-01-09T09:00:00.000Z',
    });
  });

  it('adds days to an expired flyer from now, so it comes back live', () => {
    expect(planFlyerExpiry({ change: { kind: 'add', days: 30 }, expiresAt: '2026-12-01T09:00:00Z', publishedAt, now })).toEqual({
      ok: true,
      expiresAt: '2027-01-18T12:00:00.000Z',
    });
  });

  it('sets an end date in the future, within two years', () => {
    expect(planFlyerExpiry({ change: { kind: 'until', at: '2027-03-01T05:59:00.000Z' }, expiresAt: '2026-12-25T09:00:00Z', publishedAt, now })).toEqual({
      ok: true,
      expiresAt: '2027-03-01T05:59:00.000Z',
    });
    expect(planFlyerExpiry({ change: { kind: 'until', at: '2026-12-18T00:00:00Z' }, expiresAt: '2026-12-25T09:00:00Z', publishedAt, now })).toMatchObject({ ok: false });
    expect(planFlyerExpiry({ change: { kind: 'until', at: '2030-01-01T00:00:00Z' }, expiresAt: '2026-12-25T09:00:00Z', publishedAt, now })).toMatchObject({ ok: false });
  });
});
