import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { EMBED_CALCULATOR_SLUGS } from '@/lib/embed/catalog';
import { bucketCalculatorInputs } from '@/lib/calculatorEvents/bucketCalculatorInputs';
import { referringDomainForSource, type CalculatorEventSource } from '@/lib/calculatorEvents/source';
import type { Database, Json } from '@/lib/supabase/types';

/** Reject bodies large enough to carry free text or unexpected payloads. */
export const CALCULATOR_EVENT_MAX_BODY_BYTES = 8 * 1024;

const SOURCES: readonly CalculatorEventSource[] = ['site', 'embed', 'lo'];

function isSource(value: unknown): value is CalculatorEventSource {
  return typeof value === 'string' && (SOURCES as readonly string[]).includes(value);
}

export async function GET() {
  return NextResponse.json({ ok: false }, { status: 405, headers: { Allow: 'POST' } });
}

/**
 * POST JSON only. Inputs are read from the body, bucketed again here, and
 * inserted with the anon key. The handler does not read the query string, IP,
 * user agent, or cookies, and it does not log the payload.
 */
export async function POST(request: Request) {
  try {
    const declaredLength = Number(request.headers.get('content-length') ?? '0');
    if (Number.isFinite(declaredLength) && declaredLength > CALCULATOR_EVENT_MAX_BODY_BYTES) {
      return NextResponse.json({ ok: true });
    }

    const raw = await request.text();
    if (raw.length > CALCULATOR_EVENT_MAX_BODY_BYTES) {
      return NextResponse.json({ ok: true });
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ ok: true });
    }

    const body = parsed as Record<string, unknown>;
    const slug = typeof body.calculator_slug === 'string' ? body.calculator_slug : '';
    if (!(EMBED_CALCULATOR_SLUGS as readonly string[]).includes(slug) || !isSource(body.source)) {
      return NextResponse.json({ ok: true });
    }

    const inputs = bucketCalculatorInputs(slug, body.inputs);
    const referringDomain = referringDomainForSource(
      body.source,
      typeof body.referring_domain === 'string' ? body.referring_domain : null
    );

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      return NextResponse.json({ ok: true });
    }

    const supabase = createClient<Database>(url, key);
    await supabase.from('calculator_events').insert({
      calculator_slug: slug,
      source: body.source,
      referring_domain: referringDomain,
      inputs: inputs as Json,
    });
  } catch {
    // Calculators must keep working when logging fails. Do not log the body.
  }

  return NextResponse.json({ ok: true });
}
