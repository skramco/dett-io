import { NextResponse } from 'next/server';
import { toLoDraftProfile } from '@/lib/lo/auth/slugClaim';
import { checkLoNmls, nmlsLookupFromEnv, type NmlsCheckStore } from '@/lib/lo/nmlsCheck';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';
import type { SupabaseClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UNAVAILABLE = 'The NMLS check did not finish. Your page stays private. Try again shortly.';

function createNmlsCheckStore(service: SupabaseClient<Database>): NmlsCheckStore {
  return {
    async verifiedHolder(nmlsId) {
      const { data, error } = await service.from('lo_profiles').select('id').eq('nmls_verified_id', nmlsId).maybeSingle();
      if (error) throw new Error('nmls holder lookup failed');
      return data?.id ?? null;
    },
    async attemptsSince(profileId, since) {
      const { count, error } = await service
        .from('lo_nmls_checks')
        .select('id', { count: 'exact', head: true })
        .eq('profile_id', profileId)
        .gte('checked_at', since.toISOString());
      if (error) throw new Error('nmls attempt lookup failed');
      return count ?? 0;
    },
    async recordCheck(row) {
      const { error } = await service.from('lo_nmls_checks').insert(row);
      if (error) throw new Error('nmls check save failed');
    },
    async markVerified({ profileId, nmlsId, name, at }) {
      // Only verify the row while it still has the NMLS ID and name that were checked.
      const { data, error } = await service
        .from('lo_profiles')
        .update({ nmls_verified_id: nmlsId, nmls_verified_at: at })
        .eq('id', profileId)
        .eq('individual_nmls_id', nmlsId)
        .eq('full_name', name)
        .select('id')
        .maybeSingle();
      if (error?.code === '23505') return 'duplicate';
      if (error || !data) throw new Error('nmls verify save failed');
      return 'ok';
    },
    async saveResult({ profileId, result, at }) {
      const { error } = await service
        .from('lo_profiles')
        .update({ nmls_check_result: result, nmls_checked_at: at })
        .eq('id', profileId);
      if (error) throw new Error('nmls result save failed');
    },
  };
}

/**
 * Runs the one-time NMLS check for the signed-in LO. The editor calls it once
 * after the name and NMLS ID are first saved, and again only when the LO
 * presses Retry. Public page views never reach this route.
 */
export async function POST() {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });

  try {
    const { data, error } = await session.supabase
      .from('lo_profiles')
      .select('*')
      .eq('owner_user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ ok: false, error: 'Claim a page first.' }, { status: 404 });

    const result = await checkLoNmls(
      {
        id: data.id,
        individual_nmls_id: data.individual_nmls_id,
        full_name: data.full_name,
        nmls_verified_id: data.nmls_verified_id,
        nmls_checked_at: data.nmls_checked_at,
      },
      { store: createNmlsCheckStore(service), lookup: nmlsLookupFromEnv(), now: new Date() },
    );
    if (!result.body.ok) return NextResponse.json(result.body, { status: result.status });

    const fresh = await session.supabase.from('lo_profiles').select('*').eq('id', data.id).maybeSingle();
    return NextResponse.json(
      { ...result.body, profile: fresh.data ? toLoDraftProfile(fresh.data) : toLoDraftProfile(data) },
      { status: result.status },
    );
  } catch {
    // Fail closed: nothing was marked verified, so the page stays private.
    return NextResponse.json({ ok: false, error: UNAVAILABLE }, { status: 503 });
  }
}
