import { NextResponse } from 'next/server';
import { recordAdminAction } from '@/lib/admin/acting';
import { saveLoDraft } from '@/lib/lo/auth/claim';
import { createClaimStore } from '@/lib/lo/auth/claimStore';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  await recordAdminAction(session.user, 'draft_save');
  const service = createServiceRoleClient();
  if (!service) {
    return NextResponse.json({ ok: false, error: 'Sign-in is not available right now. Try again shortly.' }, { status: 503 });
  }
  const body = await readJsonObject(request, 48_000);
  if (!body) return NextResponse.json({ ok: false, error: 'Enter the draft details again.' }, { status: 400 });
  try {
    const result = await saveLoDraft(session.user.id, body, createClaimStore(session.supabase, service));
    return NextResponse.json(result.body, { status: result.status });
  } catch {
    return NextResponse.json({ ok: false, error: 'Sign-in is not available right now. Try again shortly.' }, { status: 503 });
  }
}
