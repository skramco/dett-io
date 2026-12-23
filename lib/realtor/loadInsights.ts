import { buildRealtorInsights, type RealtorFlyerRow, type RealtorInsights } from '@/lib/realtor/insights';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

/** Insights for a signed-in agent email, or null when the database is unavailable. */
export async function loadRealtorInsights(email: string, now = new Date()): Promise<RealtorInsights | null> {
  const client = createServiceRoleClient();
  if (!client) return null;
  const { data, error } = await client.rpc('realtor_listing_flyers', { agent_email: email });
  if (error) {
    console.error('Realtor insights query failed');
    return null;
  }
  return buildRealtorInsights((data ?? []) as RealtorFlyerRow[], now);
}
