import { NextResponse } from 'next/server';
import { checkLoSlug } from '@/lib/lo/auth/claim';
import { createClaimStore } from '@/lib/lo/auth/claimStore';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getLoSessionUser();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const service = createServiceRoleClient();
  if (!service) {
    return NextResponse.json({ ok: false, error: 'Sign-in is not available right now. Try again shortly.' }, { status: 503 });
  }
  const slug = new URL(request.url).searchParams.get('slug') ?? '';
  try {
    const result = await checkLoSlug(slug, createClaimStore(session.supabase, service));
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false, error: 'Sign-in is not available right now. Try again shortly.' }, { status: 503 });
  }
}
