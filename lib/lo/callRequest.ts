import { cleanSingleLine } from '@/lib/lo/share';

/**
 * "Have them call me" requests from the desktop Call popup. A visitor on a
 * computer leaves a name and phone number, and the LO or listing agent gets
 * one email asking them to call back. Nothing is stored.
 */

export type CallRequestTo = 'lo' | 'realtor';

export interface CallRequestFields {
  slug: string;
  /** Flyer id when the request comes from a property flyer. */
  pageId: string | null;
  to: CallRequestTo;
  name: string;
  phone: string;
}

const PHONE_CHARS = /^[0-9+().\-\s]{7,24}$/;

/** US numbers need 10 digits (11 with a leading 1). Anything else is rejected. */
export function normalizeCallbackPhone(value: string): string | null {
  const cleaned = cleanSingleLine(value, 24);
  if (!PHONE_CHARS.test(cleaned)) return null;
  let digits = cleaned.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  if (digits.length !== 10) return null;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** Shown beside the checkbox and copied into the email the LO or agent receives. */
export function callRequestConsentText(contactName: string, topic: string | null): string {
  const about = topic ? ` about ${topic}` : '';
  return `By checking this box, you ask ${contactName} to call you at this number${about}. This is not an application.`;
}

/** Display form of a stored phone number, e.g. "(555) 123-4567". Falls back to the text as typed. */
export function displayPhone(phone: string): string {
  return normalizeCallbackPhone(phone) ?? phone.trim();
}

export function parseCallRequest(body: Record<string, unknown>): CallRequestFields | null {
  if (body.consent !== true) return null;
  const slug = typeof body.slug === 'string' ? body.slug : '';
  const pageId = typeof body.pageId === 'string' && body.pageId ? body.pageId.slice(0, 200) : null;
  const to = body.to === 'realtor' ? 'realtor' : body.to === 'lo' ? 'lo' : null;
  if (!slug || !to) return null;
  // Only flyers name a listing agent.
  if (to === 'realtor' && !pageId) return null;
  if (typeof body.name !== 'string' || typeof body.phone !== 'string') return null;
  const name = cleanSingleLine(body.name, 80);
  const phone = normalizeCallbackPhone(body.phone);
  if (!name || !phone) return null;
  return { slug, pageId, to, name, phone };
}
