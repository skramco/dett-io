import type { SupabaseClient } from '@supabase/supabase-js';
import { buildAdminOverview, type AdminOverview } from '@/lib/admin/admin';
import { withoutDeleted } from '@/lib/admin/deleteLo';
import type { Database } from '@/lib/supabase/types';

const MAX_ROWS = 10000;

function must<T>(result: { data: T[] | null; error: { message: string } | null }, label: string): T[] {
  if (result.error) throw new Error(`admin ${label} read failed: ${result.error.message}`);
  return result.data ?? [];
}

/** Reads every table the admin page shows, with the service role. Server only. */
export async function loadAdminOverview(service: SupabaseClient<Database>, now: Date): Promise<AdminOverview> {
  const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [profiles, billing, payments, ledger, picks, flyers, freeUsage, events, users] = await Promise.all([
    service.from('lo_profiles').select('*').order('created_at', { ascending: false }).limit(MAX_ROWS),
    service
      .from('lo_billing')
      .select('profile_id, status, billing_period, current_period_end, cancel_at_period_end, calculator_addon, remove_branding')
      .limit(MAX_ROWS),
    service.from('lo_payments').select('profile_id, amount_cents').limit(MAX_ROWS * 10),
    service.from('lo_credit_ledger').select('profile_id, amount_cents').limit(MAX_ROWS * 10),
    service.from('lo_profile_calculators').select('profile_id').limit(MAX_ROWS * 20),
    service.from('lo_property_pages').select('profile_id').limit(MAX_ROWS * 10),
    service.from('lo_flyer_usage').select('nmls_id').eq('charge', 'free').limit(MAX_ROWS * 10),
    service.from('lo_page_events').select('profile_id, kind').gte('created_at', since).limit(200000),
    service.auth.admin.listUsers({ page: 1, perPage: 1000 }).catch(() => null),
  ]);

  const accountEmails = new Map<string, string>();
  for (const user of users && !users.error ? users.data.users : []) {
    if (user.email) accountEmails.set(user.id, user.email);
  }

  return buildAdminOverview({
    // Deleted LOs (and so their flyers, calculators and events) drop out of every count.
    profiles: withoutDeleted(must(profiles, 'profiles')),
    billing: must(billing, 'billing'),
    payments: must(payments, 'payments'),
    ledger: must(ledger, 'ledger'),
    picks: must(picks, 'picks'),
    flyers: must(flyers, 'flyers'),
    freeUsage: must(freeUsage, 'flyer usage'),
    events: must(events, 'events'),
    accountEmails,
    now,
  });
}
