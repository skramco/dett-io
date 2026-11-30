import { NextResponse } from 'next/server';
import { loAuthRedirectOrigin } from '@/lib/lo/auth/redirectOrigin';
import { createLoServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Google returns here after Supabase Auth. The OAuth client secret is not read
 * in this app. Mark pastes it into Supabase Auth settings only. See the README.
 * The redirect always stays on /lo/claim.
 */
export async function GET(request: Request) {
  const origin = loAuthRedirectOrigin(request);
  const code = new URL(request.url).searchParams.get('code');
  if (!code) return NextResponse.redirect(`${origin}/lo/start?error=google`);

  const supabase = await createLoServerClient();
  if (!supabase) return NextResponse.redirect(`${origin}/lo/start?error=google`);

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/lo/start?error=google`);
  return NextResponse.redirect(`${origin}/lo/claim`);
}
