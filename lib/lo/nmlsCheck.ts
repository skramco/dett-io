/**
 * ENG-676 automated NMLS check. NOT CALLED TODAY: Dett.io approves each
 * NMLS ID by hand from /admin. This module is kept as the hook for later
 * automation once a licensed feed is in place.
 *
 * Source: a licensed NMLS data feed behind NMLS_LOOKUP_URL (for example an
 * NMLS B2B ACCESS subscription, or a vendor licensed to resell it). The
 * public NMLS Consumer Access site is never fetched or scraped: its Terms of
 * Use bar scraping programs, bulk or repetitive requests, and commercial
 * reuse. Until NMLS_LOOKUP_URL is set, every check returns "unavailable" and
 * the page stays private (fail closed).
 *
 * The check runs once per NMLS ID and name. Page views never call it. A
 * retry is a deliberate LO action and is capped per day. Only the NMLS ID,
 * the submitted name, the matched name and the result are stored.
 */

export type NmlsCheckResult = 'verified' | 'mismatch' | 'not_found' | 'unavailable' | 'duplicate' | 'rejected';

export interface NmlsRecord {
  nmlsId: string;
  /** Full legal name on the NMLS record. */
  name: string;
  entityType: 'individual' | 'company';
}

export interface NmlsLookup {
  /** Short label stored with each check, e.g. "nmls-b2b". */
  source: string;
  /** null when the ID has no record. Throws on an outage, bad response or timeout. */
  lookup(nmlsId: string, signal: AbortSignal): Promise<NmlsRecord | null>;
}

export const NMLS_LOOKUP_TIMEOUT_MS = 8000;
/** Deliberate retries per profile per rolling day. The first check counts. */
export const NMLS_CHECKS_PER_DAY = 3;
export const NMLS_SUPPORT_EMAIL = 'support@dett.io';

const NMLS_ID = /^\d{1,12}$/;
const SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'v']);

/** Lowercase name tokens without accents, punctuation, suffixes or middle initials. */
export function nameTokens(name: string): string[] {
  const tokens = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, ' ')
    .replace(/['-]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => !SUFFIXES.has(token));
  if (tokens.length <= 2) return tokens;
  const [first, ...rest] = tokens;
  const last = rest.pop()!;
  return [first, ...rest.filter((token) => token.length > 1), last];
}

/**
 * First and last name must both match the record. Middle names may differ or
 * be left out. Anything less is a mismatch, never a pass.
 */
export function namesMatch(submitted: string, recordName: string): boolean {
  const left = nameTokens(submitted);
  const right = nameTokens(recordName);
  if (left.length < 2 || right.length < 2) return false;
  return left[0] === right[0] && left[left.length - 1] === right[right.length - 1];
}

export interface NmlsLookupOutcome {
  result: Exclude<NmlsCheckResult, 'duplicate'>;
  matchedName: string | null;
  source: string;
}

/** One lookup with a hard timeout. Any failure is "unavailable", never a pass. */
export async function runNmlsLookup(
  input: { nmlsId: string; name: string },
  lookup: NmlsLookup | null,
  timeoutMs = NMLS_LOOKUP_TIMEOUT_MS,
): Promise<NmlsLookupOutcome> {
  if (!lookup) return { result: 'unavailable', matchedName: null, source: 'not-configured' };
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('timeout'));
      }, timeoutMs);
    });
    const record = await Promise.race([lookup.lookup(input.nmlsId, controller.signal), timeout]);
    if (!record || record.entityType !== 'individual' || record.nmlsId.trim() !== input.nmlsId) {
      return { result: 'not_found', matchedName: null, source: lookup.source };
    }
    if (!namesMatch(input.name, record.name)) {
      return { result: 'mismatch', matchedName: null, source: lookup.source };
    }
    return { result: 'verified', matchedName: record.name.trim().slice(0, 120), source: lookup.source };
  } catch {
    return { result: 'unavailable', matchedName: null, source: lookup.source };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface NmlsCheckRow {
  profile_id: string;
  nmls_id: string;
  submitted_name: string;
  result: NmlsCheckResult;
  matched_name: string | null;
  source: string;
  checked_at: string;
}

export interface NmlsCheckStore {
  /** The profile that already holds this verified NMLS ID, if any. */
  verifiedHolder(nmlsId: string): Promise<string | null>;
  /** Checks recorded for this profile at or after the given time. */
  attemptsSince(profileId: string, since: Date): Promise<number>;
  recordCheck(row: NmlsCheckRow): Promise<void>;
  /** Writes the verified ID on the profile. "duplicate" when another profile holds it. */
  markVerified(input: { profileId: string; nmlsId: string; name: string; at: string }): Promise<'ok' | 'duplicate'>;
  /** Writes the latest result on the profile so the editor can show it without a lookup. */
  saveResult(input: { profileId: string; result: NmlsCheckResult; at: string }): Promise<void>;
}

export type NmlsCheckResponse =
  | { status: 200; body: { ok: true; result: NmlsCheckResult; cached: boolean; checkedAt: string | null; message: string } }
  | { status: 400 | 429; body: { ok: false; error: string } };

export const NMLS_RESULT_MESSAGES: Record<NmlsCheckResult, string> = {
  verified: 'Your NMLS ID is verified. Your page can publish.',
  mismatch: `The name on your NMLS record does not match the name on your page. Use your name as it appears on NMLS, then retry. If it still does not match, email ${NMLS_SUPPORT_EMAIL}. Your page stays private.`,
  not_found: `We could not find an individual NMLS record for that ID. Check the number, then retry, or email ${NMLS_SUPPORT_EMAIL}. Your page stays private.`,
  unavailable: `We could not complete the NMLS check right now. Your page stays private. Retry later, or email ${NMLS_SUPPORT_EMAIL}.`,
  rejected: `Dett.io could not approve this NMLS ID. Your page stays private. Check your name and NMLS ID match your NMLS record, save, and email ${NMLS_SUPPORT_EMAIL}.`,
  duplicate: `This NMLS ID already backs another Dett.io page. One NMLS ID can back one page. Email ${NMLS_SUPPORT_EMAIL} if that is a mistake. Your page stays private.`,
};

/**
 * Runs the sign-up check for one profile. A profile already verified for
 * this NMLS ID returns the stored result without a lookup.
 */
export async function checkLoNmls(
  profile: {
    id: string;
    individual_nmls_id: string | null;
    full_name: string | null;
    nmls_verified_id: string | null;
    nmls_checked_at: string | null;
  },
  deps: { store: NmlsCheckStore; lookup: NmlsLookup | null; now: Date; timeoutMs?: number },
): Promise<NmlsCheckResponse> {
  const nmlsId = (profile.individual_nmls_id ?? '').trim();
  const name = (profile.full_name ?? '').trim();
  if (!NMLS_ID.test(nmlsId) || nameTokens(name).length < 2) {
    return {
      status: 400,
      body: { ok: false, error: 'Save your full name and individual NMLS ID first, then run the check.' },
    };
  }
  if (profile.nmls_verified_id === nmlsId) {
    return {
      status: 200,
      body: { ok: true, result: 'verified', cached: true, checkedAt: profile.nmls_checked_at, message: NMLS_RESULT_MESSAGES.verified },
    };
  }

  const at = deps.now.toISOString();
  const since = new Date(deps.now.getTime() - 24 * 60 * 60 * 1000);
  if ((await deps.store.attemptsSince(profile.id, since)) >= NMLS_CHECKS_PER_DAY) {
    return {
      status: 429,
      body: { ok: false, error: `You have used today's NMLS checks. Try again tomorrow, or email ${NMLS_SUPPORT_EMAIL}.` },
    };
  }

  const holder = await deps.store.verifiedHolder(nmlsId);
  let result: NmlsCheckResult;
  let matchedName: string | null = null;
  let source = 'dett';
  if (holder && holder !== profile.id) {
    result = 'duplicate';
  } else {
    const outcome = await runNmlsLookup({ nmlsId, name }, deps.lookup, deps.timeoutMs);
    result = outcome.result;
    matchedName = outcome.matchedName;
    source = outcome.source;
    if (result === 'verified') {
      const marked = await deps.store.markVerified({ profileId: profile.id, nmlsId, name, at });
      if (marked === 'duplicate') {
        result = 'duplicate';
        matchedName = null;
      }
    }
  }

  await deps.store.recordCheck({
    profile_id: profile.id,
    nmls_id: nmlsId,
    submitted_name: name.slice(0, 120),
    result,
    matched_name: matchedName,
    source,
    checked_at: at,
  });
  await deps.store.saveResult({ profileId: profile.id, result, at });
  return { status: 200, body: { ok: true, result, cached: false, checkedAt: at, message: NMLS_RESULT_MESSAGES[result] } };
}

/**
 * Licensed-feed adapter. Expects GET {NMLS_LOOKUP_URL}/{id} with a bearer
 * token, answering 404 for no record or JSON
 * { "nmls_id": "123", "entity_type": "individual", "name": "Jane Q Doe" }.
 * Returns null when the feed is not configured.
 */
export function nmlsLookupFromEnv(env: Record<string, string | undefined> = process.env): NmlsLookup | null {
  const base = env.NMLS_LOOKUP_URL?.trim();
  const token = env.NMLS_LOOKUP_TOKEN?.trim();
  if (!base || !token || !base.startsWith('https://')) return null;
  return {
    source: env.NMLS_LOOKUP_SOURCE?.trim() || 'nmls-licensed-feed',
    async lookup(nmlsId, signal) {
      const response = await fetch(`${base.replace(/\/+$/, '')}/${encodeURIComponent(nmlsId)}`, {
        headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
        signal,
        cache: 'no-store',
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`lookup ${response.status}`);
      const body = (await response.json()) as Record<string, unknown>;
      const id = typeof body.nmls_id === 'string' || typeof body.nmls_id === 'number' ? String(body.nmls_id) : '';
      const name = typeof body.name === 'string' ? body.name : '';
      const entityType = body.entity_type === 'individual' ? 'individual' : 'company';
      if (!id || !name) throw new Error('lookup shape');
      return { nmlsId: id, name, entityType };
    },
  };
}
