/**
 * Dett.io admin access. DETT_ADMIN_EMAILS holds a comma separated list of
 * sign-in emails. With the variable unset, nobody is an admin.
 */
export function adminEmails(raw: string | undefined = process.env.DETT_ADMIN_EMAILS): string[] {
  return (raw ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.includes('@'));
}

export function isAdminEmail(email: string | null | undefined, raw?: string): boolean {
  const normalized = (email ?? '').trim().toLowerCase();
  if (!normalized) return false;
  return adminEmails(raw).includes(normalized);
}

/** Cookie that holds the profile an admin is editing as. Honored only for an admin session. */
export const ADMIN_ACT_AS_COOKIE = 'dett_admin_act_as';
/** An admin support session lasts 2 hours, then the admin is back to their own account. */
export const ADMIN_ACT_AS_MAX_AGE = 2 * 60 * 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseActAsProfileId(value: unknown): string | null {
  return typeof value === 'string' && UUID.test(value.trim()) ? value.trim().toLowerCase() : null;
}

/** Shown when an admin acting as an LO tries something that moves money or signs for the LO. */
export const ADMIN_ACTING_BLOCKED =
  'Not available while you are editing as this loan officer. Payments, credits, plan changes and publishing stay with the loan officer.';
