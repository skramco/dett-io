import { isLoSlug } from '@/lib/lo/display';
import { loadPublishableLoProfile } from '@/lib/lo/loadProfile';
import { isShareCalculatorSlug, isShareId, sanitizeShareInputs, type ShareInputs } from '@/lib/lo/share';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

export interface PublicSharedResult {
  id: string;
  calculatorSlug: string;
  inputs: ShareInputs;
}

/**
 * A saved result opens only when the profile is public and the id belongs to it.
 * Unpublished profiles 404, the same way the page itself does.
 * The service role reads the row. anon has no grant.
 */
export async function loadPublicSharedResult(slug: string, id: string): Promise<PublicSharedResult | null> {
  if (!isLoSlug(slug) || !isShareId(id)) return null;
  const profile = await loadPublishableLoProfile(slug);
  if (!profile) return null;
  const admin = createServiceRoleClient();
  if (!admin) return null;
  const { data, error } = await admin
    .from('lo_shared_results')
    .select('id, profile_id, calculator_slug, inputs')
    .eq('id', id)
    .maybeSingle();
  if (error || !data || data.profile_id !== profile.id) return null;
  if (!isShareCalculatorSlug(data.calculator_slug)) return null;
  const inputs = sanitizeShareInputs(data.inputs);
  if (!inputs) return null;
  return { id: data.id, calculatorSlug: data.calculator_slug, inputs };
}
