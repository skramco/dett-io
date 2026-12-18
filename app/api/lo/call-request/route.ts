import { render } from '@react-email/render';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import CallRequestEmail from '@/emails/CallRequestEmail';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { callRequestConsentText, parseCallRequest } from '@/lib/lo/callRequest';
import { emailMailtoHref, isLoSlug, toPublicLoProfile } from '@/lib/lo/display';
import { loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { fetchPublishableLoProfile } from '@/lib/lo/loadProfile';
import { loPageUrl, loPropertyPageUrl } from '@/lib/lo/publicUrls';
import { clientIp, takeRateLimitSlot } from '@/lib/lo/share';
import { loHasFeature, loPlanTier } from '@/lib/lo/tier';

const buckets = new Map<string, number[]>();
const HOUR_MS = 60 * 60 * 1000;
const PER_IP_LIMIT = 5;
const FROM = 'Dett <noreply@dett.io>';

type Recipient = { name: string; email: string; source: string; topic: string | null; pageUrl: string };

/**
 * "Have them call me" from the desktop Call popup. Emails the visitor's name
 * and number to the LO, or to the listing agent on a flyer. Nothing is stored.
 */
export async function POST(request: Request) {
  const body = await readJsonObject(request, 2048);
  const fields = body ? parseCallRequest(body) : null;
  if (!fields || !isLoSlug(fields.slug)) {
    return NextResponse.json({ error: 'Enter your name and a 10-digit phone number, and check the box.' }, { status: 400 });
  }

  let recipient: Recipient | null = null;
  if (fields.pageId) {
    const model = await loadFlyerPage(fields.slug, fields.pageId);
    if (model.kind !== 'live' || !model.flyer) {
      return NextResponse.json({ error: 'This flyer is no longer available.' }, { status: 404 });
    }
    const { flyer, profile } = model;
    const pageUrl = loPropertyPageUrl(fields.slug, model.pageId, flyer);
    const source = `your flyer for ${flyer.address}`;
    if (fields.to === 'lo') {
      recipient = profile.email ? { name: profile.fullName, email: profile.email, source, topic: flyer.address, pageUrl } : null;
    } else if (flyer.realtor && emailMailtoHref(flyer.realtor.email)) {
      recipient = {
        name: flyer.realtor.name,
        email: flyer.realtor.email!.trim(),
        source: `the flyer for your listing at ${flyer.address}`,
        topic: flyer.address,
        pageUrl,
      };
    }
  } else {
    const row = await fetchPublishableLoProfile(fields.slug);
    const profile = row ? toPublicLoProfile(row) : null;
    if (!row || !profile) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    // Lead delivery is a paid feature on LO pages. Free pages show the number and QR code only.
    if (!loHasFeature(loPlanTier(row), 'lead_email')) {
      return NextResponse.json({ error: 'Not available on this page' }, { status: 403 });
    }
    recipient = profile.email
      ? { name: profile.fullName, email: profile.email, source: 'your Dett page', topic: null, pageUrl: loPageUrl(fields.slug) }
      : null;
  }
  if (!recipient) return NextResponse.json({ error: 'This contact cannot take call requests.' }, { status: 404 });

  if (!takeRateLimitSlot(buckets, `${clientIp(request)}:${fields.slug}`, PER_IP_LIMIT, HOUR_MS, Date.now())) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Call requests are unavailable right now. Please dial the number.' }, { status: 503 });

  try {
    const html = await render(
      CallRequestEmail({
        recipientName: recipient.name,
        visitorName: fields.name,
        visitorPhone: fields.phone,
        source: recipient.source,
        pageUrl: recipient.pageUrl,
        consentText: callRequestConsentText(recipient.name, recipient.topic),
      }),
    );
    const { error } = await new Resend(apiKey).emails.send({
      from: FROM,
      to: [recipient.email],
      subject: `Please call ${fields.name} at ${fields.phone}`,
      html,
    });
    if (error) throw new Error('send failed');
  } catch {
    console.error('Call request email failed');
    return NextResponse.json({ error: 'That did not send. Try again shortly, or dial the number.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
