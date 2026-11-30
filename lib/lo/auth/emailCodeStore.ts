import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import type { EmailCodeDirectory, EmailCodeSend } from '@/lib/lo/auth/emailCode';

type Row = Database['public']['Tables']['lo_auth_email_sends']['Row'];
type Client = SupabaseClient<Database>;

function toSend(row: Row): EmailCodeSend {
  return {
    id: row.id,
    email: row.email,
    sentAt: Date.parse(row.sent_at),
    failedAttempts: row.failed_attempts,
    invalidatedAt: row.invalidated_at ? Date.parse(row.invalidated_at) : null,
  };
}

const COLUMNS = 'id, email, sent_at, failed_attempts, invalidated_at';

/**
 * Service-role access to send times and failure counts.
 * The table does not store the code.
 */
export function createEmailCodeDirectory(client: Client): EmailCodeDirectory {
  return {
    async recentSends(email, sinceMs) {
      const { data, error } = await client
        .from('lo_auth_email_sends')
        .select(COLUMNS)
        .eq('email', email)
        .gte('sent_at', new Date(sinceMs).toISOString());
      if (error) throw new Error('email code directory unavailable');
      return (data ?? []).map(toSend);
    },
    async recordSend(email, sentAt) {
      const { data, error } = await client
        .from('lo_auth_email_sends')
        .insert({ email, sent_at: new Date(sentAt).toISOString(), failed_attempts: 0 })
        .select(COLUMNS)
        .single();
      if (error || !data) throw new Error('email code directory unavailable');
      return toSend(data);
    },
    async addFailure(id) {
      const { data: current, error: readError } = await client
        .from('lo_auth_email_sends')
        .select(COLUMNS)
        .eq('id', id)
        .maybeSingle();
      if (readError || !current) throw new Error('email code directory unavailable');
      const { data, error } = await client
        .from('lo_auth_email_sends')
        .update({ failed_attempts: current.failed_attempts + 1 })
        .eq('id', id)
        .select(COLUMNS)
        .single();
      if (error || !data) throw new Error('email code directory unavailable');
      return toSend(data);
    },
    async markInvalid(id, at) {
      const { error } = await client
        .from('lo_auth_email_sends')
        .update({ invalidated_at: new Date(at).toISOString() })
        .eq('id', id);
      if (error) throw new Error('email code directory unavailable');
    },
    async deleteOlderThan(beforeMs) {
      const { error } = await client
        .from('lo_auth_email_sends')
        .delete()
        .lt('sent_at', new Date(beforeMs).toISOString());
      if (error) throw new Error('email code directory unavailable');
    },
  };
}
