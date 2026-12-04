import type { SupabaseClient } from '@supabase/supabase-js';
import { flyerAccess, type FlyerAccess } from '@/lib/lo/flyerAccess';
import { loPlanTier } from '@/lib/lo/tier';
import { freeFlyersUsed } from '@/lib/stripe/ledger';
import type { Database } from '@/lib/supabase/types';

/** Server check for the flyer tools (lookup, photos, agent). Reads the NMLS free count with the service role. */
export async function flyerAccessForProfile(
  profile: {
    billing_exempt: boolean;
    subscription_status: string | null;
    free_plan_chosen?: boolean | null;
    nmls_verified_id?: string | null;
  },
  service: SupabaseClient<Database> | null,
): Promise<FlyerAccess> {
  const tier = loPlanTier(profile);
  if (tier !== 'free') return flyerAccess(tier, null);
  if (!profile.nmls_verified_id || !service) return flyerAccess(tier, null);
  return flyerAccess(tier, await freeFlyersUsed(service, profile.nmls_verified_id));
}
