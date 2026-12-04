import type { LoPageEventKind } from '@/lib/supabase/types';

/**
 * ENG-676 LO page analytics. One row per event in lo_page_events. No IP
 * address, user agent, cookie, or borrower data is stored: only the page,
 * the kind of event, the calculator, the flyer, and whether a QR code led
 * there. Bots that name themselves are skipped.
 */
export const LO_TRACKED_KINDS = ['page_view', 'calculator_open', 'flyer_view', 'apply_click', 'call_click', 'email_click'] as const;

/** Taps on the apply, Call, and Email buttons. Every plan sees these counts. */
export const LO_BUTTON_CLICK_KINDS = ['apply_click', 'call_click', 'email_click'] as const;
export type LoButtonClickKind = (typeof LO_BUTTON_CLICK_KINDS)[number];

export interface LoButtonClicks {
  apply: number;
  call: number;
  email: number;
}

/** Counts button taps by kind. Other rows are ignored. */
export function countLoButtonClicks(rows: readonly { kind: string }[]): LoButtonClicks {
  const out: LoButtonClicks = { apply: 0, call: 0, email: 0 };
  for (const row of rows) {
    if (row.kind === 'apply_click') out.apply += 1;
    else if (row.kind === 'call_click') out.call += 1;
    else if (row.kind === 'email_click') out.email += 1;
  }
  return out;
}
export type LoTrackedKind = (typeof LO_TRACKED_KINDS)[number];

/** Query flag that QR codes add to the link, so scans can be counted. */
export const QR_SOURCE_PARAM = 'src';
export const QR_SOURCE_VALUE = 'qr';

export function withQrSource(url: string): string {
  return `${url}${url.includes('?') ? '&' : '?'}${QR_SOURCE_PARAM}=${QR_SOURCE_VALUE}`;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;

export interface LoTrackInput {
  slug: string;
  kind: LoTrackedKind;
  calculator: string | null;
  pageId: string | null;
  source: 'qr' | null;
}

export function parseLoTrack(body: unknown): LoTrackInput | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const record = body as Record<string, unknown>;
  const slug = typeof record.slug === 'string' ? record.slug.trim() : '';
  const kind = record.kind;
  if (!SLUG.test(slug) || slug.length > 80) return null;
  if (typeof kind !== 'string' || !(LO_TRACKED_KINDS as readonly string[]).includes(kind)) return null;
  const calculator = typeof record.calculator === 'string' && SLUG.test(record.calculator) ? record.calculator : null;
  const pageId = typeof record.pageId === 'string' && UUID.test(record.pageId) ? record.pageId : null;
  if (kind === 'calculator_open' && !calculator) return null;
  if (kind === 'flyer_view' && !pageId) return null;
  return {
    slug,
    kind: kind as LoTrackedKind,
    calculator: kind === 'calculator_open' ? calculator : null,
    pageId: kind === 'flyer_view' ? pageId : null,
    source: record.source === QR_SOURCE_VALUE ? 'qr' : null,
  };
}

export function isLikelyBot(userAgent: string | null): boolean {
  return !userAgent || BOT.test(userAgent);
}

export interface LoEventRow {
  kind: LoPageEventKind;
  calculator_slug: string | null;
  property_page_id: string | null;
  source: string | null;
  created_at: string;
}

export interface LoAnalyticsSummary {
  days: number;
  pageViews: number;
  qrScans: number;
  calculatorOpens: number;
  flyerViews: number;
  shares: number;
  leads: number;
  buttonClicks: LoButtonClicks;
  /** Most opened calculators first. */
  calculators: { slug: string; count: number }[];
  /** Views per day, oldest first, one entry per day in the window. */
  daily: { date: string; views: number }[];
}

/** Counts events in the last `days` days. Rows outside the window are ignored. */
export function summarizeLoEvents(rows: readonly LoEventRow[], now: Date, days = 30): LoAnalyticsSummary {
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const daily = new Map<string, number>();
  for (let index = days - 1; index >= 0; index -= 1) {
    daily.set(new Date(now.getTime() - index * 24 * 60 * 60 * 1000).toISOString().slice(0, 10), 0);
  }
  const calculators = new Map<string, number>();
  const summary: LoAnalyticsSummary = {
    days,
    pageViews: 0,
    qrScans: 0,
    calculatorOpens: 0,
    flyerViews: 0,
    shares: 0,
    leads: 0,
    buttonClicks: { apply: 0, call: 0, email: 0 },
    calculators: [],
    daily: [],
  };
  for (const row of rows) {
    const at = new Date(row.created_at);
    if (!(at >= start && at <= now)) continue;
    if (row.source === 'qr' || row.kind === 'qr_scan') summary.qrScans += 1;
    if (row.kind === 'page_view' || row.kind === 'flyer_view') {
      const key = at.toISOString().slice(0, 10);
      if (daily.has(key)) daily.set(key, (daily.get(key) ?? 0) + 1);
    }
    if (row.kind === 'page_view') summary.pageViews += 1;
    else if (row.kind === 'flyer_view') summary.flyerViews += 1;
    else if (row.kind === 'share') summary.shares += 1;
    else if (row.kind === 'lead') summary.leads += 1;
    else if (row.kind === 'apply_click') summary.buttonClicks.apply += 1;
    else if (row.kind === 'call_click') summary.buttonClicks.call += 1;
    else if (row.kind === 'email_click') summary.buttonClicks.email += 1;
    else if (row.kind === 'calculator_open') {
      summary.calculatorOpens += 1;
      if (row.calculator_slug) calculators.set(row.calculator_slug, (calculators.get(row.calculator_slug) ?? 0) + 1);
    }
  }
  summary.calculators = [...calculators.entries()]
    .map(([slug, count]) => ({ slug, count }))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
  summary.daily = [...daily.entries()].map(([date, views]) => ({ date, views }));
  return summary;
}
