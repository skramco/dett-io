import { render } from '@react-email/render';
import { cookies } from 'next/headers';
import { Resend } from 'resend';
import type { SupabaseClient } from '@supabase/supabase-js';
import RealtorSignInCodeEmail from '@/emails/RealtorSignInCodeEmail';
import {
  REALTOR_SESSION_COOKIE,
  realtorEmailForToken,
  type RealtorCodeSend,
  type RealtorCodeStore,
  type RealtorRequestDeps,
  type RealtorSessionStore,
  type RealtorVerifyDeps,
} from '@/lib/realtor/auth';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;
type CodeRow = Database['public']['Tables']['realtor_sign_in_codes']['Row'];

export const REALTOR_SIGN_IN_FROM = 'Dett <noreply@dett.io>';

const CODE_COLUMNS = 'id, email, code_salt, code_hash, sent_at, failed_attempts, invalidated_at';

function toSend(row: CodeRow): RealtorCodeSend {
  return {
    id: row.id,
    email: row.email,
    sentAt: Date.parse(row.sent_at),
    failedAttempts: row.failed_attempts,
    invalidatedAt: row.invalidated_at ? Date.parse(row.invalidated_at) : null,
    salt: row.code_salt,
    hash: row.code_hash,
  };
}

function fail(): never {
  throw new Error('realtor sign-in store unavailable');
}

export function createRealtorCodeStore(client: Client): RealtorCodeStore {
  return {
    async recentSends(email, sinceMs) {
      const { data, error } = await client
        .from('realtor_sign_in_codes')
        .select(CODE_COLUMNS)
        .eq('email', email)
        .gte('sent_at', new Date(sinceMs).toISOString());
      if (error) fail();
      return (data ?? []).map(toSend);
    },
    async recordSend({ email, salt, hash, sentAt }) {
      const { data, error } = await client
        .from('realtor_sign_in_codes')
        .insert({ email, code_salt: salt, code_hash: hash, sent_at: new Date(sentAt).toISOString(), failed_attempts: 0 })
        .select(CODE_COLUMNS)
        .single();
      if (error || !data) fail();
      return toSend(data);
    },
    async addFailure(id) {
      const { data: current, error: readError } = await client
        .from('realtor_sign_in_codes')
        .select('failed_attempts')
        .eq('id', id)
        .maybeSingle();
      if (readError || !current) fail();
      const next = current.failed_attempts + 1;
      const { error } = await client.from('realtor_sign_in_codes').update({ failed_attempts: next }).eq('id', id);
      if (error) fail();
      return next;
    },
    async markInvalid(id, at) {
      const { error } = await client
        .from('realtor_sign_in_codes')
        .update({ invalidated_at: new Date(at).toISOString() })
        .eq('id', id);
      if (error) fail();
    },
    async deleteOlderThan(beforeMs) {
      const { error } = await client
        .from('realtor_sign_in_codes')
        .delete()
        .lt('sent_at', new Date(beforeMs).toISOString());
      if (error) fail();
    },
  };
}

export function createRealtorSessionStore(client: Client): RealtorSessionStore {
  return {
    async create({ tokenHash, email, expiresAt }) {
      const { error } = await client
        .from('realtor_sessions')
        .insert({ token_hash: tokenHash, email, expires_at: new Date(expiresAt).toISOString() });
      if (error) fail();
    },
    async find(tokenHash, now) {
      const { data, error } = await client
        .from('realtor_sessions')
        .select('email')
        .eq('token_hash', tokenHash)
        .gt('expires_at', new Date(now).toISOString())
        .maybeSingle();
      if (error) fail();
      return data?.email ?? null;
    },
    async remove(tokenHash) {
      const { error } = await client.from('realtor_sessions').delete().eq('token_hash', tokenHash);
      if (error) fail();
    },
    async deleteExpired(now) {
      const { error } = await client.from('realtor_sessions').delete().lte('expires_at', new Date(now).toISOString());
      if (error) fail();
    },
  };
}

async function mailCode(email: string, code: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  try {
    const html = await render(RealtorSignInCodeEmail({ code }));
    const { error } = await new Resend(apiKey).emails.send({
      from: REALTOR_SIGN_IN_FROM,
      to: [email],
      subject: 'Your Dett listing insights code',
      html,
    });
    if (error) {
      console.error('Realtor sign-in email failed');
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function buildRealtorRequestDeps(): RealtorRequestDeps | null {
  const client = createServiceRoleClient();
  if (!client || !process.env.RESEND_API_KEY) return null;
  return {
    codes: createRealtorCodeStore(client),
    async hasFlyers(email) {
      const { data, error } = await client.rpc('realtor_email_has_flyers', { agent_email: email });
      if (error) fail();
      return data === true;
    },
    mail: mailCode,
  };
}

export function buildRealtorVerifyDeps(): RealtorVerifyDeps | null {
  const client = createServiceRoleClient();
  if (!client) return null;
  return { codes: createRealtorCodeStore(client), sessions: createRealtorSessionStore(client) };
}

/** The signed-in Realtor's email from the session cookie, or null. */
export async function getRealtorSessionEmail(): Promise<string | null> {
  const client = createServiceRoleClient();
  if (!client) return null;
  const token = (await cookies()).get(REALTOR_SESSION_COOKIE)?.value;
  return realtorEmailForToken(token, createRealtorSessionStore(client), Date.now());
}
