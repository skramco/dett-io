import type { SupabaseClient } from '@supabase/supabase-js';
import { LoPublishBlockedError, type ClaimStore } from '@/lib/lo/auth/claim';
import { initialDraftPicks, toLoDraftProfile, type DraftPatch } from '@/lib/lo/auth/slugClaim';
import { calculatorAllowance } from '@/lib/lo/entitlements';
import { planCalculatorPickWrites } from '@/lib/lo/editor';
import type { CalculatorAddon } from '@/lib/lo/editorPlan';
import type { Database } from '@/lib/supabase/types';
import { diagnoseSavedProfile, type Rpc } from '@/lib/lo/auth/publishDiagnosis';

type Client = SupabaseClient<Database>;
type ProfileRow = Database['public']['Tables']['lo_profiles']['Row'];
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
        .select('*')
        .eq('owner_user_id', userId)
        .maybeSingle();
      if (error) throw new Error('profile lookup failed');
      return data ? toLoDraftProfile(data) : null;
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
        .select('*')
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
      return { ok: true, profile: toLoDraftProfile(data as ProfileRow) };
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
        .select('*')
        .maybeSingle();
      if (error) throw new Error('draft save failed');
      return data ? toLoDraftProfile(data) : null;
    },
    async loadPicks(profileId) {
      const { data, error } = await userClient
        .from('lo_profile_calculators')
        .select('calculator_slug, sort_order')
        .eq('profile_id', profileId)
        .order('sort_order', { ascending: true });
      if (error) throw new Error('calculator lookup failed');
      return (data ?? []).map((row) => ({
        calculator_slug: row.calculator_slug,
        sort_order: row.sort_order,
      }));
    },
    async calculatorAllowance(profileId) {
      const { data: profile, error } = await userClient
        .from('lo_profiles')
        .select('billing_exempt, subscription_status')
        .eq('id', profileId)
        .maybeSingle();
      if (error) throw new Error('profile lookup failed');
      const billing = await userClient
        .from('lo_billing')
        .select('calculator_addon, extra_calculator_qty')
        .eq('profile_id', profileId)
        .maybeSingle();
      if (billing.error) throw new Error('billing lookup failed');
      const addon: CalculatorAddon =
        billing.data?.calculator_addon === 'each' || billing.data?.calculator_addon === 'all'
          ? billing.data.calculator_addon
          : 'none';
      return calculatorAllowance({
        billingExempt: profile?.billing_exempt === true,
        subscriptionActive: profile?.subscription_status === 'active',
        addon,
        extraQuantity: billing.data?.extra_calculator_qty ?? 0,
      });
    },
    async replacePicks(profileId, picks) {
      const current = await this.loadPicks(profileId);
      const plan = planCalculatorPickWrites(current, picks);
      for (const slug of plan.deleteSlugs) {
        const { error, count } = await userClient
          .from('lo_profile_calculators')
          .delete({ count: 'exact' })
          .eq('profile_id', profileId)
          .eq('calculator_slug', slug);
        if (error || count === 0) throw new Error('calculator save failed');
      }
      for (const update of [...plan.tempUpdates, ...plan.finalUpdates]) {
        const { error } = await userClient
          .from('lo_profile_calculators')
          .update({ sort_order: update.sort_order })
          .eq('profile_id', profileId)
          .eq('calculator_slug', update.calculator_slug);
        if (error) throw new Error('calculator save failed');
      }
      if (plan.inserts.length > 0) {
        const { error } = await userClient.from('lo_profile_calculators').insert(
          plan.inserts.map((pick) => ({
            profile_id: profileId,
            calculator_slug: pick.calculator_slug,
            sort_order: pick.sort_order,
          })),
        );
        if (error) throw new Error('calculator save failed');
      }
    },
    async setPublished(profileId, userId, published, attestation) {
      if (attestation) {
        const { error: attestError } = await serviceClient
          .from('lo_profiles')
          .update({
            company_attested_at: attestation.company_attested_at,
            company_attestation_text: attestation.company_attestation_text,
          })
          .eq('id', profileId)
          .eq('owner_user_id', userId);
        if (attestError) throw new Error('publish failed');
      }
      const { data, error } = await userClient
        .from('lo_profiles')
        .update({ published })
        .eq('id', profileId)
        .eq('owner_user_id', userId)
        .select('*')
        .maybeSingle();
      if (error) {
        if (error.code === '42501' || /not ready to publish/i.test(error.message)) {
          throw new LoPublishBlockedError();
        }
        throw new Error('publish failed');
      }
      return data ? toLoDraftProfile(data) : null;
    },
    async diagnosePublish(profileId) {
      const { data, error } = await serviceClient.from('lo_profiles').select('*').eq('id', profileId).maybeSingle();
      if (error || !data) return [];
      const rpc: Rpc = (fn, args) => (serviceClient.rpc as unknown as Rpc).call(serviceClient, fn, args);
      return diagnoseSavedProfile(rpc, data);
    },
    async clearCompanyAttestation(profileId, userId) {
      const { data, error } = await serviceClient
        .from('lo_profiles')
        .update({
          company_attested_at: null,
          company_attestation_text: null,
          published: false,
        })
        .eq('id', profileId)
        .eq('owner_user_id', userId)
        .select('*')
        .maybeSingle();
      if (error) throw new Error('draft save failed');
      return data ? toLoDraftProfile(data) : null;
    },
  };
}
