import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { REALTOR_SESSION_COOKIE, hashSessionToken } from '@/lib/realtor/auth';
import { createRealtorSessionStore } from '@/lib/realtor/authServer';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  const token = (await cookies()).get(REALTOR_SESSION_COOKIE)?.value;
  const client = createServiceRoleClient();
  if (token && client) {
    try {
      await createRealtorSessionStore(client).remove(hashSessionToken(token));
    } catch {
      // The cookie is cleared below either way.
    }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(REALTOR_SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return response;
}
