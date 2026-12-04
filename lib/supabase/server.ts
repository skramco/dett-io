import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ADMIN_ACT_AS_COOKIE, isAdminEmail, parseActAsProfileId } from '@/lib/admin/access';
import { createServiceRoleClient } from './serviceRole';
import type { Database } from './types';

export interface LoSessionUser {
  id: string;
  email: string | null;
  /** Set while a Dett.io admin is editing as this LO for support: the admin's own sign-in email. */
  actingAdmin?: string | null;
  /** The profile the admin is editing, while acting. */
  actingProfileId?: string | null;
}

/**
 * Server Supabase client for the signed-in loan officer.
 * Uses the anon key plus the session cookie. RLS still applies.
 * Returns null when the public Supabase env vars are missing.
 */
export async function createLoServerClient(): Promise<SupabaseClient<Database> | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const cookieStore = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can read cookies but cannot always write them.
          // Route handlers and the auth callback can.
        }
      },
    },
  });
}

/** The signed-in user, never an admin acting as someone else. Admin pages and routes use this. */
export async function getRealLoSessionUser(): Promise<{
  supabase: SupabaseClient<Database>;
  user: LoSessionUser;
} | null> {
  const supabase = await createLoServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return {
    supabase,
    user: { id: data.user.id, email: data.user.email ?? null },
  };
}

/**
 * The LO this request acts for. Normally the signed-in user. When a Dett.io
 * admin (DETT_ADMIN_EMAILS) has started "Edit as LO" from /admin, it is that
 * LO, read with the service role, and user.actingAdmin names the admin.
 * The act-as cookie alone does nothing: the admin check runs on every call.
 */
export async function getLoSessionUser(): Promise<{
  supabase: SupabaseClient<Database>;
  user: LoSessionUser;
} | null> {
  const real = await getRealLoSessionUser();
  if (!real) return null;
  const cookieStore = await cookies();
  const target = parseActAsProfileId(cookieStore.get(ADMIN_ACT_AS_COOKIE)?.value);
  if (!target || !isAdminEmail(real.user.email)) return real;
  const service = createServiceRoleClient();
  if (!service) return real;
  const { data, error } = await service.from('lo_profiles').select('owner_user_id, email').eq('id', target).maybeSingle();
  if (error || !data?.owner_user_id) return real;
  return {
    supabase: service,
    user: { id: data.owner_user_id, email: data.email, actingAdmin: real.user.email, actingProfileId: target },
  };
}
