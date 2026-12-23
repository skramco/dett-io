/**
 * Admin changes to a flyer's expiry. Adding days counts from the current
 * expiry, or from now when the flyer has already expired, so an expired flyer
 * comes back live for that many days. An end date sets the expiry outright.
 */

export const FLYER_EXTEND_MAX_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;
/** The latest end date the admin can set, counted from now. */
const MAX_AHEAD_MS = 2 * 365 * DAY_MS;

export type FlyerExpiryChange = { kind: 'add'; days: number } | { kind: 'until'; at: string };

export function parseFlyerExpiryChange(body: Record<string, unknown> | null): FlyerExpiryChange | null {
  if (!body) return null;
  if (body.add_days !== undefined) {
    const days = Number(body.add_days);
    if (!Number.isInteger(days) || days < 1 || days > FLYER_EXTEND_MAX_DAYS) return null;
    return { kind: 'add', days };
  }
  if (typeof body.until === 'string' && body.until.length <= 40 && !Number.isNaN(Date.parse(body.until))) {
    return { kind: 'until', at: new Date(body.until).toISOString() };
  }
  return null;
}

export function planFlyerExpiry(input: {
  change: FlyerExpiryChange;
  expiresAt: string;
  publishedAt: string;
  now: Date;
}): { ok: true; expiresAt: string } | { ok: false; error: string } {
  const nowMs = input.now.getTime();
  let next: number;
  if (input.change.kind === 'add') {
    const base = Math.max(Date.parse(input.expiresAt), nowMs);
    next = base + input.change.days * DAY_MS;
  } else {
    next = Date.parse(input.change.at);
    if (next <= nowMs) return { ok: false, error: 'Pick an end date in the future.' };
  }
  if (next > nowMs + MAX_AHEAD_MS) return { ok: false, error: 'Pick an end date within two years.' };
  if (next <= Date.parse(input.publishedAt)) return { ok: false, error: 'The end date must be after the flyer was published.' };
  return { ok: true, expiresAt: new Date(next).toISOString() };
}
