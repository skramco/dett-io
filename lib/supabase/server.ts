import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

export interface LoSessionUser {
  id: string;
  email: string | null;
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

export async function getLoSessionUser(): Promise<{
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
