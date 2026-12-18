import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { PROPERTY_PAGE_ID } from '@/lib/lo/loadFlyerPage';

type Client = SupabaseClient<Database>;

export type DeleteFlyerResult = 'deleted' | 'not-found';

/**
 * Deletes one of the officer's own flyers. The row is removed for good, so the
 * link and its QR code redirect to the officer page. Usage, credit and
 * analytics rows keep their history (their link to the flyer becomes null),
 * so a deleted flyer still counts toward the free flyers and is not refunded.
 */
export async function deleteOwnedFlyer(service: Client, profileId: string, pageId: string): Promise<DeleteFlyerResult> {
  if (!PROPERTY_PAGE_ID.test(pageId)) return 'not-found';
  const { data, error } = await service
    .from('lo_property_pages')
    .delete()
    .eq('id', pageId)
    .eq('profile_id', profileId)
    .select('id');
  if (error) throw new Error('flyer delete failed');
  return data && data.length > 0 ? 'deleted' : 'not-found';
}
