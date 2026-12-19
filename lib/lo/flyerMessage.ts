import { normalizeCallbackPhone } from '@/lib/lo/callRequest';
import { cleanSingleLine } from '@/lib/lo/share';

/**
 * The Email popup on a live flyer. A buyer writes a message to the flyer's
 * loan officer or listing agent, and Dett sends it once, with the buyer's
 * address as the reply-to. Nothing is stored.
 *
 * Compliance: the email to the listing agent may say the inquiry came through
 * the LO's flyer and carry the LO's branding, but it is only a buyer's
 * question. It must never ask the agent to refer buyers to the LO, or present
 * the inquiry as given in return for referrals (RESPA Section 8).
 */

export type FlyerMessageTo = 'lo' | 'realtor';

export interface FlyerMessageFields {
  slug: string;
  to: FlyerMessageTo;
  name: string;
  email: string;
  /** Formatted US number, or null when the buyer left it blank. */
  phone: string | null;
  subject: string;
  message: string;
}

const EMAIL_PATTERN = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/;
export const FLYER_MESSAGE_MAX = 2000;
const SUBJECT_MAX = 140;

/** Subject the popup starts with. Both name the property address. */
export function defaultFlyerSubject(to: FlyerMessageTo, address: string): string {
  return to === 'lo' ? `Getting a loan for ${address}` : `Question about ${address}`;
}

/** Message the popup starts with. The buyer can change it. */
export function defaultFlyerMessage(to: FlyerMessageTo, address: string): string {
  return to === 'lo'
    ? `Hi, I'm interested in ${address} and would like to talk about getting a loan for it.`
    : `Hi, I'm interested in ${address} and would like to learn more or set up a showing.`;
}

/** Fine print under the Send button. */
export function flyerMessageNotice(contactName: string): string {
  return `Sending gives ${contactName} your name and contact details so they can reply. This is not an application.`;
}

/** Keeps line breaks (at most one blank line in a row), drops other control characters. */
export function cleanMessage(value: string, max = FLYER_MESSAGE_MAX): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

/** The subject always names the property, so the recipient knows which listing it is about. */
export function flyerMessageSubject(subject: string, to: FlyerMessageTo, address: string): string {
  const clean = cleanSingleLine(subject, SUBJECT_MAX);
  if (!clean) return defaultFlyerSubject(to, address);
  if (clean.toLowerCase().includes(address.toLowerCase())) return clean;
  return cleanSingleLine(`${clean} (${address})`, SUBJECT_MAX + address.length + 3);
}

export function isFlyerMessageEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

export function parseFlyerMessage(body: Record<string, unknown>): FlyerMessageFields | null {
  const slug = typeof body.slug === 'string' ? body.slug : '';
  const to = body.to === 'realtor' ? 'realtor' : body.to === 'lo' ? 'lo' : null;
  if (!slug || !to) return null;
  if (typeof body.name !== 'string' || typeof body.email !== 'string' || typeof body.message !== 'string') return null;
  const name = cleanSingleLine(body.name, 80);
  const email = body.email.trim().toLowerCase();
  const message = cleanMessage(body.message);
  if (!name || !isFlyerMessageEmail(email) || !message) return null;
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const phone = rawPhone ? normalizeCallbackPhone(rawPhone) : null;
  if (rawPhone && !phone) return null;
  const subject = typeof body.subject === 'string' ? cleanSingleLine(body.subject, SUBJECT_MAX) : '';
  return { slug, to, name, email, phone, subject, message };
}

/** "Jane Doe via Dett" for the From line, without characters that break an address header. */
export function fromDisplayName(name: string): string {
  const safe = cleanSingleLine(name.replace(/["<>\\,;:@]/g, ''), 60);
  return safe ? `${safe} via Dett` : 'Dett';
}
