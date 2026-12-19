import { render } from '@react-email/render';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import FlyerInquiryEmail from '@/emails/FlyerInquiryEmail';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { emailMailtoHref, isLoSlug } from '@/lib/lo/display';
import { flyerLoBrand } from '@/lib/lo/flyerEmail';
import { flyerMessageSubject, fromDisplayName, parseFlyerMessage } from '@/lib/lo/flyerMessage';
import { loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { loPropertyPageUrl } from '@/lib/lo/publicUrls';
import { clientIp, takeRateLimitSlot } from '@/lib/lo/share';

const buckets = new Map<string, number[]>();
const HOUR_MS = 60 * 60 * 1000;
const PER_IP_LIMIT = 5;

type RouteParams = { params: Promise<{ pageId: string }> };

/**
 * The Email popup on a live flyer. Sends the buyer's message once to the
 * flyer's loan officer or listing agent, in the LO's brand, with the buyer's
 * address as reply-to. Nothing is stored.
 */
export async function POST(request: Request, { params }: RouteParams) {
  const { pageId } = await params;
  const body = await readJsonObject(request, 8192);
  const fields = body ? parseFlyerMessage(body) : null;
  if (!fields || !isLoSlug(fields.slug)) {
    return NextResponse.json({ error: 'Enter your name, a valid email and a message.' }, { status: 400 });
  }

  const model = await loadFlyerPage(fields.slug, pageId);
  if (model.kind !== 'live' || !model.flyer) {
    return NextResponse.json({ error: 'This flyer is no longer available.' }, { status: 404 });
  }
  const { flyer, profile } = model;

  let recipient: { name: string; email: string } | null = null;
  if (fields.to === 'lo') {
    recipient = profile.email && emailMailtoHref(profile.email) ? { name: profile.fullName, email: profile.email.trim() } : null;
  } else if (flyer.realtor && emailMailtoHref(flyer.realtor.email)) {
    recipient = { name: flyer.realtor.name, email: flyer.realtor.email!.trim() };
  }
  if (!recipient) return NextResponse.json({ error: 'This contact cannot take messages here.' }, { status: 404 });

  if (!takeRateLimitSlot(buckets, `${clientIp(request)}:${pageId}`, PER_IP_LIMIT, HOUR_MS, Date.now())) {
    return NextResponse.json({ error: 'Too many messages. Try again later.' }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Messages are unavailable right now. Please call instead.' }, { status: 503 });

  try {
    const html = await render(
      FlyerInquiryEmail({
        ...flyerLoBrand(profile),
        audience: fields.to,
        recipientName: recipient.name,
        address: flyer.address,
        visitorName: fields.name,
        visitorEmail: fields.email,
        visitorPhone: fields.phone,
        message: fields.message,
        pageUrl: loPropertyPageUrl(fields.slug, model.pageId, flyer),
      }),
    );
    const { error } = await new Resend(apiKey).emails.send({
      // The LO's name on the From line, so the listing agent sees whose flyer brought the inquiry.
      from: `${fromDisplayName(profile.fullName)} <noreply@dett.io>`,
      to: [recipient.email],
      replyTo: fields.email,
      subject: flyerMessageSubject(fields.subject, fields.to, flyer.address),
      html,
    });
    if (error) throw new Error('send failed');
  } catch {
    console.error('Flyer message email failed');
    return NextResponse.json({ error: 'That did not send. Try again shortly, or call instead.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
