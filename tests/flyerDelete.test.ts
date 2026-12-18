import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { deleteOwnedFlyer } from '../lib/lo/deleteFlyer';

const root = path.join(__dirname, '..');
const PAGE = '3f2b6c1e-8a4d-4c2e-9b1a-0d5e7f9a1b2c';

function fakeClient(rows: { id: string }[] | null, error: unknown = null) {
  const calls: { table?: string; filters: [string, string][]; deleted: boolean } = { filters: [], deleted: false };
  const builder = {
    delete() {
      calls.deleted = true;
      return builder;
    },
    eq(column: string, value: string) {
      calls.filters.push([column, value]);
      return builder;
    },
    select() {
      return Promise.resolve({ data: rows, error });
    },
  };
  const client = {
    from(table: string) {
      calls.table = table;
      return builder;
    },
  };
  return { client: client as never, calls };
}

describe('deleting a flyer', () => {
  it('deletes only a flyer the officer owns', async () => {
    const { client, calls } = fakeClient([{ id: PAGE }]);
    await expect(deleteOwnedFlyer(client, 'profile-1', PAGE)).resolves.toBe('deleted');
    expect(calls.table).toBe('lo_property_pages');
    expect(calls.deleted).toBe(true);
    expect(calls.filters).toEqual([
      ['id', PAGE],
      ['profile_id', 'profile-1'],
    ]);
  });

  it('reports not found for someone else’s flyer or a bad id', async () => {
    const { client } = fakeClient([]);
    await expect(deleteOwnedFlyer(client, 'profile-1', PAGE)).resolves.toBe('not-found');
    const untouched = fakeClient([{ id: PAGE }]);
    await expect(deleteOwnedFlyer(untouched.client, 'profile-1', 'not-a-uuid')).resolves.toBe('not-found');
    expect(untouched.calls.deleted).toBe(false);
  });

  it('throws when the database fails', async () => {
    const { client } = fakeClient(null, { message: 'boom' });
    await expect(deleteOwnedFlyer(client, 'profile-1', PAGE)).rejects.toThrow('flyer delete failed');
  });

  it('keeps usage, credit and analytics history so a delete never refunds a flyer', () => {
    const sql = readFileSync(path.join(root, 'lib/supabase/lo-free-tier.sql'), 'utf8');
    const references = sql.match(/REFERENCES lo_property_pages\(id\)[^,\n]*/g) ?? [];
    expect(references.length).toBeGreaterThan(0);
    for (const ref of references) expect(ref).toContain('ON DELETE SET NULL');
  });

  it('is signed in, owner scoped, and blocked while an admin acts as the officer', () => {
    const route = readFileSync(path.join(root, 'app/api/lo/flyers/[pageId]/route.ts'), 'utf8');
    expect(route).toContain('export async function DELETE');
    expect(route).toContain('getLoSessionUser()');
    expect(route).toContain("blockWhileActing(session.user, 'flyer_delete')");
    expect(route).toContain(".eq('owner_user_id', session.user.id)");
  });

  it('sends a deleted flyer link to the officer page', () => {
    const loader = readFileSync(path.join(root, 'lib/lo/loadFlyerPage.ts'), 'utf8');
    expect(loader).toContain("return officer.data && !officer.error ? { kind: 'expired' } : { kind: 'not-found' };");
  });
});
