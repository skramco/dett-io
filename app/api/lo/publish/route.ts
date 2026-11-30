import { NextResponse } from 'next/server';
import { setLoPublished } from '@/lib/lo/auth/claim';
import { createClaimStore } from '@/lib/lo/auth/claimStore';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const service = createServiceRoleClient();
  if (!service) {
    return NextResponse.json({ ok: false, error: 'Sign-in is not available right now. Try again shortly.' }, { status: 503 });
  }
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ ok: false, error: 'Choose publish or unpublish.' }, { status: 400 });
  try {
    const result = await setLoPublished(session.user.id, body, createClaimStore(session.supabase, service));
    return NextResponse.json(result.body, { status: result.status });
  } catch {
    return NextResponse.json({ ok: false, error: 'Sign-in is not available right now. Try again shortly.' }, { status: 503 });
  }
}
