import { NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin/admin';
import { readJsonObject } from '@/lib/lo/auth/readJson';
import { parseCompanyDomain } from '@/lib/lo/preapprovalLabel';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { getRealLoSessionUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Admin only. Allowlists a point-of-sale host for a company (by company NMLS
 * ID), so the apply note can say the link opens on the company's site.
 * Dett never hosts an application form.
 */
export async function POST(request: Request) {
  const session = await getRealLoSessionUser();
  if (!session || !isAdminEmail(session.user.email)) return NextResponse.json({ ok: false }, { status: 404 });
  const body = await readJsonObject(request);
  const companyNmlsId = typeof body?.company_nmls_id === 'string' && /^\d{1,12}$/.test(body.company_nmls_id.trim()) ? body.company_nmls_id.trim() : null;
  const host = parseCompanyDomain(body?.host);
  const action = body?.action === 'remove' ? 'remove' : body?.action === 'add' ? 'add' : null;
  if (!companyNmlsId || !host || !action) {
    return NextResponse.json({ ok: false, error: 'Enter a company NMLS ID and a host such as apply.example.com.' }, { status: 400 });
  }
  const service = createServiceRoleClient();
  if (!service) return NextResponse.json({ ok: false, error: 'The service role key is not set.' }, { status: 503 });
  const result =
    action === 'add'
      ? await service
          .from('lo_company_apply_hosts')
          .upsert({ company_nmls_id: companyNmlsId, host, created_by: session.user.email ?? null }, { onConflict: 'company_nmls_id,host' })
      : await service.from('lo_company_apply_hosts').delete().eq('company_nmls_id', companyNmlsId).eq('host', host);
  if (result.error) return NextResponse.json({ ok: false, error: 'That change did not save. Run sql/7 first.' }, { status: 503 });
  return NextResponse.json({ ok: true });
}
