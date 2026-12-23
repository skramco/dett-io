import { NextResponse } from 'next/server';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { clientIp, takeRateLimitSlot } from '@/lib/lo/share';
import { REALTOR_EMAIL_INVALID, REALTOR_UNAVAILABLE, requestRealtorCode } from '@/lib/realtor/auth';
import { buildRealtorRequestDeps } from '@/lib/realtor/authServer';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const buckets = new Map<string, number[]>();
const PER_MINUTE = 10;

/** Mails a sign-in code, but only to an agent email that a flyer shows. Answers the same either way. */
export async function POST(request: Request) {
  if (!takeRateLimitSlot(buckets, clientIp(request), PER_MINUTE, 60_000, Date.now())) {
    return NextResponse.json({ ok: false, error: 'Too many tries. Wait a minute and try again.' }, { status: 429 });
  }
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ ok: false, error: REALTOR_EMAIL_INVALID }, { status: 400 });
  const deps = buildRealtorRequestDeps();
  if (!deps) return NextResponse.json({ ok: false, error: REALTOR_UNAVAILABLE }, { status: 503 });
  const result = await requestRealtorCode(body.email, deps, Date.now());
  return NextResponse.json(result.body, { status: result.status });
}
