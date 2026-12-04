import { NextResponse } from 'next/server';
import { ADMIN_ACTING_BLOCKED } from '@/lib/admin/access';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import type { LoSessionUser } from '@/lib/supabase/server';

/**
 * Writes one row to lo_admin_audit while an admin is editing as an LO.
 * Does nothing for a normal LO session. Never throws: the audit must not
 * break the request, and a missing table only loses the row.
 */
export async function recordAdminAction(user: LoSessionUser, action: string, detail: string | null = null): Promise<void> {
  if (!user.actingAdmin || !user.actingProfileId) return;
  await writeAdminAudit({ adminEmail: user.actingAdmin, profileId: user.actingProfileId, action, detail });
}

export async function writeAdminAudit(row: {
  adminEmail: string;
  profileId: string | null;
  action: string;
  detail?: string | null;
}): Promise<void> {
  try {
    const service = createServiceRoleClient();
    if (!service) return;
    await service.from('lo_admin_audit').insert({
      admin_email: row.adminEmail.slice(0, 254),
      profile_id: row.profileId,
      action: row.action.slice(0, 60),
      detail: row.detail ? row.detail.slice(0, 500) : null,
    });
  } catch {
    // Audit is best effort.
  }
}

/**
 * Returns a 403 when an admin acting as an LO calls a route that moves money,
 * spends credit, changes the plan, or signs for the LO. The attempt is logged.
 */
export async function blockWhileActing(user: LoSessionUser, action: string): Promise<NextResponse | null> {
  if (!user.actingAdmin) return null;
  await recordAdminAction(user, `blocked:${action}`);
  return NextResponse.json({ ok: false, error: ADMIN_ACTING_BLOCKED, adminActing: true }, { status: 403 });
}
