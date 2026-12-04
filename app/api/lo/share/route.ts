import { NextResponse } from 'next/server';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { isLoSlug } from '@/lib/lo/display';
import { loadLoCalculatorPicks } from '@/lib/lo/loadPicks';
import { fetchPublishableLoProfile } from '@/lib/lo/loadProfile';
import { loHasFeature, loPlanTier } from '@/lib/lo/tier';
import {
  clientIp,
  createShareId,
  isShareCalculatorSlug,
  sanitizeShareInputs,
  sharePath,
  takeRateLimitSlot,
} from '@/lib/lo/share';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { recordLoEvent } from '@/lib/lo/analyticsServer';

const buckets = new Map<string, number[]>();
const HOUR_MS = 60 * 60 * 1000;
const SHARE_LIMIT = 30;

export async function POST(request: Request) {
  const body = await readJsonObject(request, 8192);
  if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const slug = typeof body.slug === 'string' ? body.slug : '';
  const calculatorSlug = typeof body.calculatorSlug === 'string' ? body.calculatorSlug : '';
  const inputs = sanitizeShareInputs(body.inputs);
  if (!isLoSlug(slug) || !isShareCalculatorSlug(calculatorSlug) || !inputs) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  if (!takeRateLimitSlot(buckets, clientIp(request), SHARE_LIMIT, HOUR_MS, Date.now())) {
    return NextResponse.json({ error: 'Too many saved links. Try again later.' }, { status: 429 });
  }

  const profile = await fetchPublishableLoProfile(slug);
  if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // Save and share is a paid feature. Free pages hide the button; this is the server check.
  if (!loHasFeature(loPlanTier(profile), 'save_share')) {
    return NextResponse.json({ error: 'Not available on this page' }, { status: 403 });
  }

  const picks = await loadLoCalculatorPicks(profile.id);
  if (!picks.some((pick) => pick.slug === calculatorSlug)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const admin = createServiceRoleClient();
  if (!admin) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });

  let id = createShareId();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { error } = await admin.from('lo_shared_results').insert({
      id,
      profile_id: profile.id,
      calculator_slug: calculatorSlug,
      inputs,
    });
    if (!error) {
      await recordLoEvent(admin, { profileId: profile.id, kind: 'share', calculatorSlug });
      return NextResponse.json({ id, path: sharePath(slug, id) });
    }
    if (!/duplicate|23505/i.test(error.message)) {
      console.error('Shared result insert failed');
      return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
    }
    id = createShareId();
  }

  return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
}
