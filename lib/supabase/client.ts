import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

/**
 * Anon Supabase client for public reads. It does not keep a signed-in session.
 * Loan officer sign-in uses lib/supabase/browser.ts and lib/supabase/server.ts.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
