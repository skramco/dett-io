import { isCatalogCalculatorSlug } from '@/lib/lo/profile';

/** Shown on the preview card and under the LO-page result. Not an offer. */
export const SHARE_ILLUSTRATION_LINE =
  'Estimate for illustration. Not a loan offer, pre-approval or commitment to lend.';

const SHARE_ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const SHARE_ID_PATTERN = /^[2-9A-HJ-NP-Za-km-z]{8,32}$/;
const INPUT_KEY = /^[A-Za-z][A-Za-z0-9]{0,40}$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE = /^[0-9+().\-\s]{7,24}$/;

export type ShareInputValue = string | number | boolean;
export type ShareInputs = Record<string, ShareInputValue>;

export function isShareId(value: string): boolean {
  return SHARE_ID_PATTERN.test(value);
}

/** At least 8 characters, from an unguessable alphabet (no 0/O/1/I/l). */
export function createShareId(bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(12))): string {
  let id = '';
  for (const byte of bytes) {
    id += SHARE_ID_ALPHABET[byte % SHARE_ID_ALPHABET.length];
  }
  return id;
}

export function sharePath(slug: string, id: string): string {
  return `/lo/${slug}/r/${id}`;
}

export function publicShareUrl(slug: string, id: string): string {
  return `https://dett.io${sharePath(slug, id)}`;
}

export function leadOptInLabel(loName: string): string {
  return `Also send these results to ${loName}. Nothing is shared with ${loName} unless you check this box.`;
}

export function leadConsentText(loName: string, company: string): string {
  return `By checking this box, you agree ${loName} at ${company} may contact you about these results. This is not an application.`;
}

export function cleanSingleLine(value: string, max: number): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * Calculator inputs only. Drops anything that is not a short primitive so a
 * shared row cannot hold visitor contact details.
 */
export function sanitizeShareInputs(value: unknown): ShareInputs | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > 60) return null;
  const inputs: ShareInputs = {};
  for (const [key, raw] of entries) {
    if (!INPUT_KEY.test(key)) return null;
    if (typeof raw === 'boolean') {
      inputs[key] = raw;
      continue;
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      inputs[key] = raw;
      continue;
    }
    if (typeof raw === 'string') {
      const text = cleanSingleLine(raw, 80);
      if (!text) return null;
      inputs[key] = text;
      continue;
    }
    return null;
  }
  return inputs;
}

export function isShareCalculatorSlug(slug: string): boolean {
  return isCatalogCalculatorSlug(slug);
}

export interface LeadFields {
  name: string;
  email: string;
  phone: string | null;
}

/** Contact fields are kept only when the visitor checked the box. */
export function leadFieldsFromConsent(args: {
  consent: unknown;
  name: unknown;
  email: unknown;
  phone: unknown;
}): LeadFields | null {
  if (args.consent !== true) return null;
  if (typeof args.name !== 'string' || typeof args.email !== 'string') return null;
  const name = cleanSingleLine(args.name, 80);
  const email = cleanSingleLine(args.email, 120);
  if (name.length < 1 || !EMAIL.test(email)) return null;
  let phone: string | null = null;
  if (typeof args.phone === 'string' && args.phone.trim() !== '') {
    const cleaned = cleanSingleLine(args.phone, 24);
    if (!PHONE.test(cleaned)) return null;
    phone = cleaned;
  }
  return { name, email, phone };
}

export function visitorShareSummary(label: string, value: string): string {
  const text = cleanSingleLine(`${label}: ${value}`.replace(/^:\s*/, ''), 160);
  return text || 'Calculator estimate';
}

export function mailtoShareHref(url: string, summary: string): string {
  const subject = encodeURIComponent(summary);
  const body = encodeURIComponent(`${summary}\n${url}\n${SHARE_ILLUSTRATION_LINE}`);
  return `mailto:?subject=${subject}&body=${body}`;
}

export function smsShareHref(url: string, summary: string): string {
  const body = encodeURIComponent(`${summary} ${url}`);
  return `sms:?&body=${body}`;
}

/**
 * Fixed-window counter. Returns false when this key is already at the limit.
 * The caller owns the map so each route can keep its own buckets.
 */
export function takeRateLimitSlot(
  buckets: Map<string, number[]>,
  key: string,
  limit: number,
  windowMs: number,
  now: number,
): boolean {
  const recent = (buckets.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  return true;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = request.headers.get('x-real-ip')?.trim();
  if (real) return real.slice(0, 64);
  return 'unknown';
}
