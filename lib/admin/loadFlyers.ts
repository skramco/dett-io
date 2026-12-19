import type { SupabaseClient } from '@supabase/supabase-js';
import { buildAdminFlyerList, type AdminFlyerList } from '@/lib/admin/flyers';
import type { Database } from '@/lib/supabase/types';

const MAX_FLYERS = 5000;
const MAX_EVENTS = 200000;

/** Every flyer, its officer and its views, read with the service role. Server only. */
export async function loadAdminFlyers(service: SupabaseClient<Database>, now: Date): Promise<AdminFlyerList> {
  const [pages, profiles, events] = await Promise.all([
    service
      .from('lo_property_pages')
      .select('id, profile_id, published_at, expires_at, flyer')
      .order('published_at', { ascending: false })
      .limit(MAX_FLYERS),
    service.from('lo_profiles').select('id, slug, full_name, published').limit(10000),
    service
      .from('lo_page_events')
      .select('property_page_id, source, created_at')
      .eq('kind', 'flyer_view')
      .not('property_page_id', 'is', null)
      .limit(MAX_EVENTS),
  ]);
  if (pages.error) throw new Error(`admin flyers read failed: ${pages.error.message}`);
  if (profiles.error) throw new Error(`admin flyer officers read failed: ${profiles.error.message}`);
  if (events.error) throw new Error(`admin flyer views read failed: ${events.error.message}`);
  return buildAdminFlyerList({ pages: pages.data ?? [], profiles: profiles.data ?? [], events: events.data ?? [], now });
}
