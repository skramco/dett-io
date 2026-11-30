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
 * RLS (lo_profile_is_publishable) hides unknown, unverified, and incomplete
 * rows. The renderable check is a second gate so a leaked draft still 404s.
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
