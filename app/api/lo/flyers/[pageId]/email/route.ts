import { render } from '@react-email/render';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import FlyerNumbersEmail from '@/emails/FlyerNumbersEmail';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { flyerEmailProps, parseFlyerEmailRequest } from '@/lib/lo/flyerEmail';
import { computeFlyerScenario } from '@/lib/lo/flyerPayment';
import { loadFlyerPage } from '@/lib/lo/loadFlyerPage';
import { loPropertyPageUrl } from '@/lib/lo/publicUrls';
import { clientIp, takeRateLimitSlot } from '@/lib/lo/share';

const buckets = new Map<string, number[]>();
const HOUR_MS = 60 * 60 * 1000;
const PER_IP_LIMIT = 5;
const FROM = 'Dett <noreply@dett.io>';

type RouteParams = { params: Promise<{ pageId: string }> };

/** Sends a buyer their own numbers from a live flyer. One email, to the address they typed. */
export async function POST(request: Request, { params }: RouteParams) {
  const { pageId } = await params;
  const body = await readJsonObject(request, 4096);
  const parsed = body ? parseFlyerEmailRequest(body) : null;
  if (!parsed) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });

  const model = await loadFlyerPage(parsed.slug, pageId);
  if (model.kind !== 'live' || !model.flyer || model.flyer.listPrice === null) {
    return NextResponse.json({ error: 'This flyer is no longer available.' }, { status: 404 });
  }

  if (!takeRateLimitSlot(buckets, `${clientIp(request)}:${pageId}`, PER_IP_LIMIT, HOUR_MS, Date.now())) {
    return NextResponse.json({ error: 'Too many emails. Try again later.' }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Email is unavailable right now. Try printing instead.' }, { status: 503 });

  const result = computeFlyerScenario(model.flyer.listPrice, parsed.scenario, model.flyer.address);
  const props = flyerEmailProps({
    flyer: model.flyer,
    profile: model.profile,
    scenario: parsed.scenario,
    result,
    pageUrl: loPropertyPageUrl(parsed.slug, model.pageId, model.flyer),
  });

  try {
    const html = await render(FlyerNumbersEmail(props));
    const { error } = await new Resend(apiKey).emails.send({
      from: FROM,
      to: [parsed.email],
      replyTo: model.profile.email ?? undefined,
      subject: `Your numbers for ${model.flyer.address}`,
      html,
    });
    if (error) throw new Error('send failed');
  } catch {
    console.error('Flyer numbers email failed');
    return NextResponse.json({ error: 'That email did not send. Try again shortly.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
