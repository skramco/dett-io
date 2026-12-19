import type { SupabaseClient } from '@supabase/supabase-js';
import { withoutDeleted } from '@/lib/admin/deleteLo';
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
    // '*' so this still works before lo-delete.sql adds deleted_at.
    service.from('lo_profiles').select('*').limit(10000),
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
  // Flyers of LOs deleted at /admin drop out with their LO.
  const live = withoutDeleted(profiles.data ?? []);
  const liveIds = new Set(live.map((profile) => profile.id));
  const livePages = (pages.data ?? []).filter((page) => liveIds.has(page.profile_id));
  return buildAdminFlyerList({ pages: livePages, profiles: live, events: events.data ?? [], now });
}
