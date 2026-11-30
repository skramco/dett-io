import { NextResponse } from 'next/server';
import { SIGN_IN_EMAIL_INVALID, normalizeSignInEmail, requestEmailCode } from '@/lib/lo/auth/emailCode';
import { buildEmailCodeRequestDeps } from '@/lib/lo/auth/emailCodeDeps';
import { readJsonObject } from '@/lib/lo/auth/readJson';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body || !normalizeSignInEmail(body.email)) {
    return NextResponse.json({ ok: false, error: SIGN_IN_EMAIL_INVALID }, { status: 400 });
  }
  const deps = buildEmailCodeRequestDeps();
  if (!deps) {
    return NextResponse.json(
      { ok: false, error: 'Sign-in is not available right now. Try again shortly.' },
      { status: 503 },
    );
  }
  const result = await requestEmailCode(body.email, deps, Date.now());
  return NextResponse.json(result.body, { status: result.status });
}
