import { cache } from 'react';
import { isRenderableLoProfile, isLoSlug, type LoProfileHeaderSource } from '@/lib/lo/display';
import type { Database } from '@/lib/supabase/types';

export type LoProfileRow = Database['public']['Tables']['lo_profiles']['Row'];

export type LoProfileFetcher = (
  slug: string,
) => Promise<{ data: LoProfileRow | null; error: { message: string } | null }>;

async function fetchLoProfileRow(slug: string) {
  const { supabase } = await import('@/lib/supabase/client');
  const { data, error } = await supabase.from('lo_profiles').select('*').eq('slug', slug).maybeSingle();
  return { data, error };
}

/**
 * Load one profile with the anon Supabase client.
 * RLS (lo_profile_is_publishable) hides unknown, unverified, incomplete,
 * unpublished, and non-exempt rows without an active subscription.
 * The renderable check is a second gate so a leaked draft still 404s.
 * Seeded samples set billing_exempt and stay public. Owner preview does not
 * use this function.
 */
export async function fetchPublishableLoProfile(
  slug: string,
  fetchRow: LoProfileFetcher = fetchLoProfileRow,
): Promise<LoProfileRow | null> {
  if (!isLoSlug(slug)) return null;
  const { data, error } = await fetchRow(slug);
  if (error) {
    throw new Error(error.message);
  }
  if (!data || !isRenderableLoProfile(data satisfies LoProfileHeaderSource)) return null;
  return data;
}

export const loadPublishableLoProfile = cache((slug: string) => fetchPublishableLoProfile(slug));

/**
 * Owner draft read. The fetcher must be an authenticated Supabase client so
 * RLS hides every row this user does not own. A mismatched owner id is dropped.
 */
export async function fetchOwnerLoProfile(
  slug: string,
  viewerUserId: string | null,
  fetchRow: LoProfileFetcher,
): Promise<LoProfileRow | null> {
  if (!viewerUserId || !isLoSlug(slug)) return null;
  const { data, error } = await fetchRow(slug);
  if (error) throw new Error(error.message);
  if (!data || data.owner_user_id !== viewerUserId) return null;
  return data;
}

export async function loadOwnerDraftLoProfile(slug: string): Promise<LoProfileRow | null> {
  const { getLoSessionUser } = await import('@/lib/supabase/server');
  const session = await getLoSessionUser();
  if (!session) return null;
  return fetchOwnerLoProfile(slug, session.user.id, async (value) => {
    const { data, error } = await session.supabase.from('lo_profiles').select('*').eq('slug', value).maybeSingle();
    return { data, error };
  });
}
