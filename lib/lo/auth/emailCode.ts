/**
 * Loan officer email-code rules.
 * Supabase Auth issues and checks the code. This module only decides when a
 * code may be sent and when a failed attempt invalidates it.
 * Responses from the handlers do not say whether an account already exists.
 */

export const EMAIL_CODE_TTL_MS = 10 * 60 * 1000;
export const EMAIL_CODE_COOLDOWN_MS = 60 * 1000;
export const EMAIL_CODE_HOUR_MS = 60 * 60 * 1000;
export const EMAIL_CODE_LOOKUP_MS = 2 * EMAIL_CODE_HOUR_MS;
export const EMAIL_CODE_MAX_SENDS_PER_HOUR = 5;
export const EMAIL_CODE_MAX_FAILURES = 5;
export const EMAIL_CODE_RETENTION_MS = 24 * EMAIL_CODE_HOUR_MS;

export const SIGN_IN_EMAIL_INVALID = 'Enter a valid email address.';
export const SIGN_IN_UNAVAILABLE = 'Sign-in is not available right now. Try again shortly.';
export const SIGN_IN_CODE_INVALID = 'That code is not valid. Request a new one.';

const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export interface EmailCodeSend {
  id: string;
  email: string;
  sentAt: number;
  failedAttempts: number;
  invalidatedAt: number | null;
}

export interface EmailCodeDirectory {
  recentSends(email: string, sinceMs: number): Promise<EmailCodeSend[]>;
  recordSend(email: string, sentAt: number): Promise<EmailCodeSend>;
  addFailure(id: string): Promise<EmailCodeSend>;
  markInvalid(id: string, at: number): Promise<void>;
  deleteOlderThan(beforeMs: number): Promise<void>;
}

export interface EmailCodeIssuer {
  /** Ask Supabase Auth for a new 6-digit code. Do not mail it here. */
  issue(email: string): Promise<{ ok: true; code: string } | { ok: false }>;
  /** Ask Supabase Auth to replace the current code. Do not mail the replacement. */
  burn(email: string): Promise<void>;
}

export interface EmailCodeMailer {
  send(email: string, code: string): Promise<boolean>;
}

export interface EmailCodeVerifier {
  verify(email: string, code: string): Promise<'valid' | 'invalid' | 'unavailable'>;
}

export interface EmailCodeRequestDeps {
  directory: EmailCodeDirectory;
  issuer: EmailCodeIssuer;
  mailer: EmailCodeMailer;
}

export interface EmailCodeVerifyDeps {
  directory: EmailCodeDirectory;
  issuer: EmailCodeIssuer;
  verifier: EmailCodeVerifier;
}

export type EmailCodeResult = {
  status: 200 | 400 | 503;
  body:
    | { ok: true; delivered: boolean; retryAfterSeconds: number }
    | { ok: true }
    | { ok: false; error: string };
};

export function normalizeSignInEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return null;
  return email;
}

export function isSixDigitCode(value: string): boolean {
  return /^\d{6}$/.test(value);
}

function secondsUntil(at: number, now: number): number {
  return Math.max(1, Math.ceil((at - now) / 1000));
}

export function latestSend(sends: readonly EmailCodeSend[]): EmailCodeSend | null {
  return sends.reduce<EmailCodeSend | null>((latest, send) => {
    if (!latest || send.sentAt >= latest.sentAt) return send;
    return latest;
  }, null);
}

/** Cooldown is 60 seconds. A sixth send inside the hour waits. */
export function evaluateSendLimit(
  sends: readonly EmailCodeSend[],
  now: number,
): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const latest = latestSend(sends);
  if (latest && now - latest.sentAt < EMAIL_CODE_COOLDOWN_MS) {
    return { ok: false, retryAfterSeconds: secondsUntil(latest.sentAt + EMAIL_CODE_COOLDOWN_MS, now) };
  }
  const recent = sends.filter((send) => now - send.sentAt < EMAIL_CODE_HOUR_MS && send.sentAt <= now);
  if (recent.length >= EMAIL_CODE_MAX_SENDS_PER_HOUR) {
    const oldest = recent.reduce((earliest, send) => (send.sentAt < earliest.sentAt ? send : earliest));
    return { ok: false, retryAfterSeconds: secondsUntil(oldest.sentAt + EMAIL_CODE_HOUR_MS, now) };
  }
  return { ok: true };
}

/** The latest code, while it is still inside 10 minutes and under 5 failures. */
export function activeCode(sends: readonly EmailCodeSend[], now: number): EmailCodeSend | null {
  const latest = latestSend(sends);
  if (!latest) return null;
  if (latest.invalidatedAt !== null) return null;
  if (latest.failedAttempts >= EMAIL_CODE_MAX_FAILURES) return null;
  if (now - latest.sentAt >= EMAIL_CODE_TTL_MS) return null;
  return latest;
}

function unavailable(): EmailCodeResult {
  return { status: 503, body: { ok: false, error: SIGN_IN_UNAVAILABLE } };
}

function invalidCode(): EmailCodeResult {
  return { status: 400, body: { ok: false, error: SIGN_IN_CODE_INVALID } };
}

export async function requestEmailCode(
  rawEmail: unknown,
  deps: EmailCodeRequestDeps,
  now: number,
): Promise<EmailCodeResult> {
  const email = normalizeSignInEmail(rawEmail);
  if (!email) return { status: 400, body: { ok: false, error: SIGN_IN_EMAIL_INVALID } };

  try {
    await deps.directory.deleteOlderThan(now - EMAIL_CODE_RETENTION_MS);
    const recent = await deps.directory.recentSends(email, now - EMAIL_CODE_HOUR_MS);
    const limit = evaluateSendLimit(recent, now);
    if (!limit.ok) {
      return { status: 200, body: { ok: true, delivered: false, retryAfterSeconds: limit.retryAfterSeconds } };
    }

    const issued = await deps.issuer.issue(email);
    if (!issued.ok || !isSixDigitCode(issued.code)) return unavailable();

    const mailed = await deps.mailer.send(email, issued.code);
    const saved = await deps.directory.recordSend(email, now);
    if (!mailed) {
      await deps.directory.markInvalid(saved.id, now);
      await deps.issuer.burn(email);
      return unavailable();
    }
    return { status: 200, body: { ok: true, delivered: true, retryAfterSeconds: 60 } };
  } catch {
    return unavailable();
  }
}

async function retireCode(
  send: EmailCodeSend,
  deps: EmailCodeVerifyDeps,
  now: number,
): Promise<void> {
  if (send.invalidatedAt === null) {
    await deps.directory.markInvalid(send.id, now);
  }
  await deps.issuer.burn(send.email);
}

export async function verifyEmailCode(
  rawEmail: unknown,
  rawCode: unknown,
  deps: EmailCodeVerifyDeps,
  now: number,
): Promise<EmailCodeResult> {
  const email = normalizeSignInEmail(rawEmail);
  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (!email || !isSixDigitCode(code)) return invalidCode();

  try {
    const sends = await deps.directory.recentSends(email, now - EMAIL_CODE_LOOKUP_MS);
    const latest = latestSend(sends);
    const active = activeCode(sends, now);
    if (!active) {
      if (
        latest &&
        latest.invalidatedAt === null &&
        (latest.failedAttempts >= EMAIL_CODE_MAX_FAILURES || now - latest.sentAt >= EMAIL_CODE_TTL_MS)
      ) {
        await retireCode(latest, deps, now);
      }
      return invalidCode();
    }

    const result = await deps.verifier.verify(email, code);
    if (result === 'unavailable') return unavailable();
    if (result === 'invalid') {
      const updated = await deps.directory.addFailure(active.id);
      if (updated.failedAttempts >= EMAIL_CODE_MAX_FAILURES) {
        await retireCode(updated, deps, now);
      }
      return invalidCode();
    }

    await deps.directory.markInvalid(active.id, now);
    return { status: 200, body: { ok: true } };
  } catch {
    return unavailable();
  }
}
