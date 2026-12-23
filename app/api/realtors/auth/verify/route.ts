import { NextResponse } from 'next/server';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { clientIp, takeRateLimitSlot } from '@/lib/lo/share';
import { REALTOR_CODE_INVALID, REALTOR_SESSION_COOKIE, REALTOR_UNAVAILABLE, verifyRealtorCode } from '@/lib/realtor/auth';
import { buildRealtorVerifyDeps } from '@/lib/realtor/authServer';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const buckets = new Map<string, number[]>();
const PER_MINUTE = 20;

export async function POST(request: Request) {
  if (!takeRateLimitSlot(buckets, clientIp(request), PER_MINUTE, 60_000, Date.now())) {
    return NextResponse.json({ ok: false, error: 'Too many tries. Wait a minute and try again.' }, { status: 429 });
  }
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ ok: false, error: REALTOR_CODE_INVALID }, { status: 400 });
  const deps = buildRealtorVerifyDeps();
  if (!deps) return NextResponse.json({ ok: false, error: REALTOR_UNAVAILABLE }, { status: 503 });
  const result = await verifyRealtorCode(body.email, body.code, deps, Date.now());
  const response = NextResponse.json(result.body, { status: result.status });
  if (result.status === 200) {
    response.cookies.set(REALTOR_SESSION_COOKIE, result.session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(result.session.expiresAt),
    });
  }
  return response;
}
