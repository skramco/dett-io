import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import {
  EMAIL_CODE_HOUR_MS,
  EMAIL_CODE_LOOKUP_MS,
  EMAIL_CODE_MAX_FAILURES,
  EMAIL_CODE_RETENTION_MS,
  EMAIL_CODE_TTL_MS,
  activeCode,
  evaluateSendLimit,
  isSixDigitCode,
  latestSend,
  normalizeSignInEmail,
  type EmailCodeSend,
} from '@/lib/lo/auth/emailCode';

/**
 * Realtor sign-in. A listing agent proves they own the email that a flyer
 * shows by entering a 6-digit code mailed to it. This is separate from loan
 * officer sign-in (Supabase Auth): a Realtor gets no Supabase user and no LO
 * page, only a session cookie that names their email.
 *
 * Codes are only mailed to an email that appears on at least one flyer, and
 * the answer is the same either way, so the form does not reveal which
 * agents are on Dett.
 */

export const REALTOR_SESSION_COOKIE = 'dett_realtor';
export const REALTOR_SESSION_DAYS = 30;
export const REALTOR_SESSION_MS = REALTOR_SESSION_DAYS * 24 * 60 * 60 * 1000;

export const REALTOR_EMAIL_INVALID = 'Enter a valid email address.';
export const REALTOR_UNAVAILABLE = 'Sign-in is not available right now. Try again shortly.';
export const REALTOR_CODE_INVALID = 'That code is not valid. Request a new one.';

export interface RealtorCodeSend extends EmailCodeSend {
  salt: string;
  hash: string;
}

export interface RealtorCodeStore {
  recentSends(email: string, sinceMs: number): Promise<RealtorCodeSend[]>;
  recordSend(send: { email: string; salt: string; hash: string; sentAt: number }): Promise<RealtorCodeSend>;
  addFailure(id: string): Promise<number>;
  markInvalid(id: string, at: number): Promise<void>;
  deleteOlderThan(beforeMs: number): Promise<void>;
}

export interface RealtorSessionStore {
  create(session: { tokenHash: string; email: string; expiresAt: number }): Promise<void>;
  find(tokenHash: string, now: number): Promise<string | null>;
  remove(tokenHash: string): Promise<void>;
  deleteExpired(now: number): Promise<void>;
}

export interface RealtorRequestDeps {
  codes: RealtorCodeStore;
  hasFlyers(email: string): Promise<boolean>;
  mail(email: string, code: string): Promise<boolean>;
  /** Defaults to a random 6-digit code. */
  newCode?: () => string;
}

export interface RealtorVerifyDeps {
  codes: RealtorCodeStore;
  sessions: RealtorSessionStore;
  /** Defaults to 32 random bytes. */
  newToken?: () => string;
}

export type RealtorRequestResult =
  | { status: 200; body: { ok: true; retryAfterSeconds: number } }
  | { status: 400 | 503; body: { ok: false; error: string } };

export type RealtorVerifyResult =
  | { status: 200; body: { ok: true }; session: { token: string; expiresAt: number } }
  | { status: 400 | 503; body: { ok: false; error: string } };

export function randomSixDigitCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function randomSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashCode(salt: string, email: string, code: string): string {
  return createHash('sha256').update(`${salt}:${email}:${code}`).digest('hex');
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

const unavailable = { status: 503, body: { ok: false, error: REALTOR_UNAVAILABLE } } as const;
const invalidCode = { status: 400, body: { ok: false, error: REALTOR_CODE_INVALID } } as const;

export async function requestRealtorCode(
  rawEmail: unknown,
  deps: RealtorRequestDeps,
  now: number,
): Promise<RealtorRequestResult> {
  const email = normalizeSignInEmail(rawEmail);
  if (!email) return { status: 400, body: { ok: false, error: REALTOR_EMAIL_INVALID } };
  try {
    await deps.codes.deleteOlderThan(now - EMAIL_CODE_RETENTION_MS);
    const recent = await deps.codes.recentSends(email, now - EMAIL_CODE_HOUR_MS);
    const limit = evaluateSendLimit(recent, now);
    if (!limit.ok) return { status: 200, body: { ok: true, retryAfterSeconds: limit.retryAfterSeconds } };

    // Same answer whether or not the email is on a flyer.
    if (!(await deps.hasFlyers(email))) return { status: 200, body: { ok: true, retryAfterSeconds: 60 } };

    const code = (deps.newCode ?? randomSixDigitCode)();
    if (!isSixDigitCode(code)) return unavailable;
    const salt = randomBytes(16).toString('hex');
    const saved = await deps.codes.recordSend({ email, salt, hash: hashCode(salt, email, code), sentAt: now });
    if (!(await deps.mail(email, code))) {
      await deps.codes.markInvalid(saved.id, now);
      return unavailable;
    }
    return { status: 200, body: { ok: true, retryAfterSeconds: 60 } };
  } catch {
    return unavailable;
  }
}

export async function verifyRealtorCode(
  rawEmail: unknown,
  rawCode: unknown,
  deps: RealtorVerifyDeps,
  now: number,
): Promise<RealtorVerifyResult> {
  const email = normalizeSignInEmail(rawEmail);
  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (!email || !isSixDigitCode(code)) return invalidCode;
  try {
    const sends = await deps.codes.recentSends(email, now - EMAIL_CODE_LOOKUP_MS);
    const active = activeCode(sends, now);
    if (!active) {
      const latest = latestSend(sends);
      if (latest && latest.invalidatedAt === null) await deps.codes.markInvalid(latest.id, now);
      return invalidCode;
    }
    const send = sends.find((item) => item.id === active.id) as RealtorCodeSend;
    if (!sameHash(hashCode(send.salt, email, code), send.hash)) {
      const failures = await deps.codes.addFailure(send.id);
      if (failures >= EMAIL_CODE_MAX_FAILURES) await deps.codes.markInvalid(send.id, now);
      return invalidCode;
    }
    await deps.codes.markInvalid(send.id, now);
    await deps.sessions.deleteExpired(now);
    const token = (deps.newToken ?? randomSessionToken)();
    const expiresAt = now + REALTOR_SESSION_MS;
    await deps.sessions.create({ tokenHash: hashSessionToken(token), email, expiresAt });
    return { status: 200, body: { ok: true }, session: { token, expiresAt } };
  } catch {
    return unavailable;
  }
}

/** The signed-in Realtor's email, or null. */
export async function realtorEmailForToken(
  token: string | undefined,
  sessions: Pick<RealtorSessionStore, 'find'>,
  now: number,
): Promise<string | null> {
  if (!token || token.length > 100) return null;
  try {
    return await sessions.find(hashSessionToken(token), now);
  } catch {
    return null;
  }
}

export { EMAIL_CODE_TTL_MS as REALTOR_CODE_TTL_MS };
