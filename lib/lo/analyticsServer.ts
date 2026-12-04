import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, LoPageEventKind } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

/** Writes one analytics event. Never throws: analytics must not break a page or a save. */
export async function recordLoEvent(
  service: Client | null,
  event: {
    profileId: string;
    kind: LoPageEventKind;
    calculatorSlug?: string | null;
    propertyPageId?: string | null;
    source?: 'qr' | 'flyer' | null;
  },
): Promise<void> {
  if (!service) return;
  try {
    await service.from('lo_page_events').insert({
      profile_id: event.profileId,
      kind: event.kind,
      calculator_slug: event.calculatorSlug ?? null,
      property_page_id: event.propertyPageId ?? null,
      source: event.source ?? null,
    });
  } catch {
    // Dropped event. Nothing else depends on it.
  }
}
