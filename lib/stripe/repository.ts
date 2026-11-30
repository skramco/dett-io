import type { SupabaseClient } from '@supabase/supabase-js';
import type { BillingRepository, LoBillingRecord } from '@/lib/stripe/billing';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;
type BillingRow = Database['public']['Tables']['lo_billing']['Row'];

function toRecord(row: BillingRow): LoBillingRecord {
  return {
    profile_id: row.profile_id,
    owner_user_id: row.owner_user_id,
    stripe_customer_id: row.stripe_customer_id,
    stripe_subscription_id: row.stripe_subscription_id,
    status: row.status,
    current_period_start: row.current_period_start,
    current_period_end: row.current_period_end,
    cancel_at_period_end: row.cancel_at_period_end,
    last_event_created: row.last_event_created,
    billing_period: row.billing_period === 'annual' ? 'annual' : 'monthly',
    calculator_addon: row.calculator_addon === 'each' || row.calculator_addon === 'all' ? row.calculator_addon : 'none',
    extra_calculator_qty: row.extra_calculator_qty,
    remove_branding: row.remove_branding,
    auto_top_up: row.auto_top_up,
    stripe_payment_method_id: row.stripe_payment_method_id,
    top_up_failed: row.top_up_failed,
    top_up_started_at: row.top_up_started_at,
    pending_top_up_intent: row.pending_top_up_intent,
  };
}

/** Service-role access. Owners cannot write this table. */
export function createBillingRepository(service: Client): BillingRepository {
  return {
    async profileOwner(profileId) {
      const { data, error } = await service
        .from('lo_profiles')
        .select('owner_user_id')
        .eq('id', profileId)
        .maybeSingle();
      if (error) throw new Error('billing profile lookup failed');
      if (!data) return undefined;
      return data.owner_user_id;
    },
    async getByProfileId(profileId) {
      const { data, error } = await service.from('lo_billing').select('*').eq('profile_id', profileId).maybeSingle();
      if (error) throw new Error('billing lookup failed');
      return data ? toRecord(data) : null;
    },
    async findBySubscriptionId(subscriptionId) {
      const { data, error } = await service
        .from('lo_billing')
        .select('*')
        .eq('stripe_subscription_id', subscriptionId)
        .maybeSingle();
      if (error) throw new Error('billing lookup failed');
      return data ? toRecord(data) : null;
    },
    async findByCustomerId(customerId) {
      const { data, error } = await service
        .from('lo_billing')
        .select('*')
        .eq('stripe_customer_id', customerId)
        .maybeSingle();
      if (error) throw new Error('billing lookup failed');
      return data ? toRecord(data) : null;
    },
    async save(record) {
      const { error } = await service.from('lo_billing').upsert(
        {
          profile_id: record.profile_id,
          owner_user_id: record.owner_user_id,
          stripe_customer_id: record.stripe_customer_id,
          stripe_subscription_id: record.stripe_subscription_id,
          status: record.status,
          current_period_start: record.current_period_start,
          current_period_end: record.current_period_end,
          cancel_at_period_end: record.cancel_at_period_end,
          last_event_created: record.last_event_created,
          billing_period: record.billing_period,
          calculator_addon: record.calculator_addon,
          extra_calculator_qty: record.extra_calculator_qty,
          remove_branding: record.remove_branding,
          auto_top_up: record.auto_top_up,
          stripe_payment_method_id: record.stripe_payment_method_id,
          top_up_failed: record.top_up_failed,
          top_up_started_at: record.top_up_started_at,
          pending_top_up_intent: record.pending_top_up_intent,
        },
        { onConflict: 'profile_id' },
      );
      if (error) throw new Error('billing save failed');
      const { error: statusError } = await service
        .from('lo_profiles')
        .update({ subscription_status: record.status })
        .eq('id', record.profile_id);
      if (statusError) throw new Error('billing save failed');
    },
  };
}
