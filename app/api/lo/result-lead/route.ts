import { render } from '@react-email/render';
import { NextResponse } from 'next/server';
import { recordLoEvent } from '@/lib/lo/analyticsServer';
import { Resend } from 'resend';
import LoResultLeadEmail from '@/emails/LoResultLeadEmail';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { isLoSlug, toPublicLoProfile } from '@/lib/lo/display';
import { fetchPublishableLoProfile } from '@/lib/lo/loadProfile';
import { loHasFeature, loPlanTier } from '@/lib/lo/tier';
import {
  cleanSingleLine,
  clientIp,
  isShareId,
  leadConsentText,
  leadFieldsFromConsent,
  publicShareUrl,
  takeRateLimitSlot,
  visitorShareSummary,
} from '@/lib/lo/share';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';

const buckets = new Map<string, number[]>();
const HOUR_MS = 60 * 60 * 1000;
const LEAD_LIMIT = 5;
const FROM = 'Dett <noreply@dett.io>';

export async function POST(request: Request) {
  const body = await readJsonObject(request, 8192);
  if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const slug = typeof body.slug === 'string' ? body.slug : '';
  const id = typeof body.id === 'string' ? body.id : '';
  const fields = leadFieldsFromConsent({
    consent: body.consent,
    name: body.name,
    email: body.email,
    phone: body.phone,
  });
  if (!isLoSlug(slug) || !isShareId(id) || !fields) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const summary = visitorShareSummary(
    typeof body.label === 'string' ? body.label : '',
    typeof body.value === 'string' ? body.value : '',
  );

  const profileRow = await fetchPublishableLoProfile(slug);
  const profile = profileRow ? toPublicLoProfile(profileRow) : null;
  if (!profileRow || !profile) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // Lead email is a paid feature. Free pages never offer it; this is the server check.
  if (!loHasFeature(loPlanTier(profileRow), 'lead_email')) {
    return NextResponse.json({ error: 'Not available on this page' }, { status: 403 });
  }

  if (!takeRateLimitSlot(buckets, `${clientIp(request)}:${profileRow.id}`, LEAD_LIMIT, HOUR_MS, Date.now())) {
    return NextResponse.json({ error: 'Too many messages. Try again later.' }, { status: 429 });
  }

  const admin = createServiceRoleClient();
  if (!admin) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });

  const { data: shared, error: sharedError } = await admin
    .from('lo_shared_results')
    .select('id, profile_id')
    .eq('id', id)
    .maybeSingle();
  if (sharedError || !shared || shared.profile_id !== profileRow.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const company = profile.companyLine || profile.companyLegalName;
  const consentText = leadConsentText(profile.fullName, company);
  const { error: insertError } = await admin.from('lo_result_leads').insert({
    profile_id: profileRow.id,
    shared_result_id: shared.id,
    visitor_name: fields.name,
    visitor_email: fields.email,
    visitor_phone: fields.phone,
    consent_text: consentText,
  });
  if (insertError) {
    console.error('Result lead insert failed');
    return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  }
  await recordLoEvent(admin, { profileId: profileRow.id, kind: 'lead' });

  const loEmail = profile.email ? cleanSingleLine(profile.email, 120) : '';
  const apiKey = process.env.RESEND_API_KEY;
  if (!loEmail || !apiKey) {
    console.error('Result lead email skipped');
    return NextResponse.json({ ok: true, emailed: false });
  }

  try {
    const html = await render(
      LoResultLeadEmail({
        loName: profile.fullName,
        visitorName: fields.name,
        visitorEmail: fields.email,
        visitorPhone: fields.phone,
        summary,
        resultUrl: publicShareUrl(slug, id),
        consentText,
      }),
    );
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: FROM,
      to: [loEmail],
      replyTo: fields.email,
      subject: 'Calculator estimates shared from your Dett page',
      html,
    });
    if (error) {
      console.error('Result lead email failed');
      return NextResponse.json({ ok: true, emailed: false });
    }
  } catch {
    console.error('Result lead email failed');
    return NextResponse.json({ ok: true, emailed: false });
  }

  return NextResponse.json({ ok: true, emailed: true });
}
