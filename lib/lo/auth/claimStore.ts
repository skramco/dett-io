import type { SupabaseClient } from '@supabase/supabase-js';
import { initialDraftPicks, isEqualHousingVariant, type DraftPatch, type LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import type { ClaimStore } from '@/lib/lo/auth/claim';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;
type ProfileRow = Database['public']['Tables']['lo_profiles']['Row'];

const DRAFT_COLUMNS =
  'id, slug, full_name, tagline, phone, email, company_legal_name, company_dba, equal_housing_variant';

function toDraft(row: ProfileRow): LoDraftProfile {
  return {
    id: row.id,
    slug: row.slug,
    full_name: row.full_name,
    tagline: row.tagline,
    phone: row.phone,
    email: row.email,
    company_legal_name: row.company_legal_name,
    company_dba: row.company_dba,
    equal_housing_variant: isEqualHousingVariant(row.equal_housing_variant) ? row.equal_housing_variant : 'opportunity',
  };
}

/**
 * Profile writes use the signed-in client so RLS applies.
 * Slug availability uses the service role so unpublished slugs count as taken
 * without returning the row.
 * The manual verification flag is left unset so the database default stays false.
 */
export function createClaimStore(userClient: Client, serviceClient: Client): ClaimStore {
  return {
    async ownedProfile(userId) {
      const { data, error } = await userClient
        .from('lo_profiles')
        .select(DRAFT_COLUMNS)
        .eq('owner_user_id', userId)
        .maybeSingle();
      if (error) throw new Error('profile lookup failed');
      return data ? toDraft(data as ProfileRow) : null;
    },
    async slugTaken(slugs) {
      if (slugs.length === 0) return new Set();
      const { data, error } = await serviceClient.from('lo_profiles').select('slug').in('slug', [...slugs]);
      if (error) throw new Error('slug lookup failed');
      return new Set((data ?? []).map((row) => row.slug));
    },
    async createProfile({ userId, slug, email }) {
      const { data, error } = await userClient
        .from('lo_profiles')
        .insert({
          slug,
          equal_housing_variant: 'opportunity',
          email,
          owner_user_id: userId,
        })
        .select(DRAFT_COLUMNS)
        .single();
      if (error) {
        if (error.code === '23505') {
          const owned = await userClient
            .from('lo_profiles')
            .select('id')
            .eq('owner_user_id', userId)
            .maybeSingle();
          if (owned.data) return { ok: false, conflict: 'owner' };
          return { ok: false, conflict: 'slug' };
        }
        throw new Error('profile create failed');
      }
      return { ok: true, profile: toDraft(data as ProfileRow) };
    },
    async ensureAffordabilityPick(profileId) {
      const { data, error } = await userClient
        .from('lo_profile_calculators')
        .select('calculator_slug, sort_order')
        .eq('profile_id', profileId);
      if (error) throw new Error('calculator lookup failed');
      const [pick] = initialDraftPicks();
      const present = (data ?? []).some(
        (row) => row.calculator_slug === pick.calculator_slug && row.sort_order === pick.sort_order,
      );
      if (present) return;
      const { error: insertError } = await userClient.from('lo_profile_calculators').insert({
        profile_id: profileId,
        calculator_slug: pick.calculator_slug,
        sort_order: pick.sort_order,
      });
      if (insertError) throw new Error('calculator save failed');
    },
    async updateProfile(profileId, userId, patch: DraftPatch) {
      const { data, error } = await userClient
        .from('lo_profiles')
        .update(patch)
        .eq('id', profileId)
        .eq('owner_user_id', userId)
        .select(DRAFT_COLUMNS)
        .maybeSingle();
      if (error) throw new Error('draft save failed');
      return data ? toDraft(data as ProfileRow) : null;
    },
  };
}
