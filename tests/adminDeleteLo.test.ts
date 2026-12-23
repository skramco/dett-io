import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { stripeCancelAlreadyDone, subscriptionNeedsCancel, withoutDeleted } from '../lib/admin/deleteLo';

const root = path.join(__dirname, '..');

describe('admin Delete LO', () => {
  it('cancels only subscriptions that can still bill', () => {
    expect(subscriptionNeedsCancel({ stripe_subscription_id: 'sub_1', status: 'active' })).toBe(true);
    expect(subscriptionNeedsCancel({ stripe_subscription_id: 'sub_1', status: 'past_due' })).toBe(true);
    expect(subscriptionNeedsCancel({ stripe_subscription_id: 'sub_1', status: 'trialing' })).toBe(true);
    expect(subscriptionNeedsCancel({ stripe_subscription_id: 'sub_1', status: 'canceled' })).toBe(false);
    expect(subscriptionNeedsCancel({ stripe_subscription_id: 'sub_1', status: 'incomplete_expired' })).toBe(false);
    expect(subscriptionNeedsCancel({ stripe_subscription_id: null, status: 'active' })).toBe(false);
    expect(subscriptionNeedsCancel(null)).toBe(false);
  });

  it('goes ahead when Stripe says the subscription is already gone', () => {
    expect(stripeCancelAlreadyDone({ code: 'resource_missing' })).toBe(true);
    expect(stripeCancelAlreadyDone({ message: 'A canceled subscription can only update its cancellation_details.' })).toBe(true);
    expect(stripeCancelAlreadyDone({ code: 'api_connection_error', message: 'timeout' })).toBe(false);
    expect(stripeCancelAlreadyDone(null)).toBe(false);
  });

  it('hides deleted profiles from the admin list', () => {
    const rows = [{ id: 'a', deleted_at: null }, { id: 'b', deleted_at: '2026-12-19T00:00:00Z' }, { id: 'c' }];
    expect(withoutDeleted(rows).map((row) => row.id)).toEqual(['a', 'c']);
  });

  it('soft-deletes in SQL and frees the slug, owner and NMLS ID', () => {
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-delete.sql'), 'utf8');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION lo_admin_delete_profile');
    expect(sql).not.toMatch(/DELETE FROM/i);
    expect(sql).toContain("slug = 'deleted-'");
    expect(sql).toContain('owner_user_id = NULL');
    expect(sql).toContain('nmls_verified_id = NULL');
    expect(sql).toContain('UPDATE lo_property_pages SET deleted_at = stamp');
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION lo_admin_delete_profile\(UUID, TEXT\) TO service_role;/);
  });

  it('keeps deleted flyers out of Realtor insights', () => {
    const sql = readFileSync(path.join(root, 'lib/supabase/realtor-insights.sql'), 'utf8');
    expect(sql.match(/p\.deleted_at IS NULL/g)?.length).toBe(3);
  });
});
