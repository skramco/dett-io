import { NextResponse } from 'next/server';
import { SIGN_IN_CODE_INVALID, isSixDigitCode, normalizeSignInEmail, verifyEmailCode } from '@/lib/lo/auth/emailCode';
import { buildEmailCodeVerifyDeps } from '@/lib/lo/auth/emailCodeDeps';
import { readJsonObject } from '@/lib/lo/auth/readJson';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!body || !normalizeSignInEmail(body.email) || !isSixDigitCode(code)) {
    return NextResponse.json({ ok: false, error: SIGN_IN_CODE_INVALID }, { status: 400 });
  }
  const deps = await buildEmailCodeVerifyDeps();
  if (!deps) {
    return NextResponse.json(
      { ok: false, error: 'Sign-in is not available right now. Try again shortly.' },
      { status: 503 },
    );
  }
  const result = await verifyEmailCode(body.email, body.code, deps, Date.now());
  return NextResponse.json(result.body, { status: result.status });
}
