'use client';

import { Box } from '@mui/material';
import { useMemo, useState } from 'react';
import { AdminApplyHosts, type ApplyHostRow } from '@/components/admin/AdminApplyHosts';
import { AdminFlyers } from '@/components/admin/AdminFlyers';
import { AdminNmlsCompare } from '@/components/admin/AdminNmlsCompare';
import { FlowButton, Note, editorColors, editorInputSx } from '@/components/lo/editor/ui';
import type { AdminOverview, AdminProfileRow, NmlsReviewAction } from '@/lib/admin/admin';
import type { AdminFlyerList } from '@/lib/admin/flyers';
import type { LoPageStatus } from '@/lib/lo/dashboard';

const STATUS_LABEL: Record<LoPageStatus, string> = {
  live: 'Live',
  pending_authorization: 'Pending authorization',
  not_approved: 'Not approved',
  plan_ended: 'Plan ended',
  draft: 'Draft',
};

type Filter = 'all' | LoPageStatus;

function money(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function day(iso: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '-' : date.toISOString().slice(0, 10);
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Box sx={{ bgcolor: '#fff', border: `1px solid ${editorColors.line}`, borderRadius: '8px', p: 1.5 }}>
      <Box sx={{ color: editorColors.muted, fontSize: 12.5 }}>{label}</Box>
      <Box sx={{ fontSize: 22, fontWeight: 700 }}>{value}</Box>
    </Box>
  );
}

const cellSx = { p: '8px 10px', borderBottom: `1px solid ${editorColors.line}`, fontSize: 13, verticalAlign: 'top', whiteSpace: 'nowrap' } as const;

function plan(row: AdminProfileRow): string {
  if (row.tier === 'exempt') return 'Sample';
  if (row.tier === 'free') return row.freeCalculator ? `Free (${row.freeCalculator})` : 'Free (no calculator)';
  if (row.tier === 'lapsed') return `Ended (${row.subscriptionStatus ?? 'none'})`;
  const period = row.billingPeriod === 'annual' ? 'yearly' : 'monthly';
  return `Paid, ${period}${row.cancelAtPeriodEnd ? ', ends' : ', renews'} ${day(row.periodEnd)}`;
}

export interface AdminAuditRow {
  id: number;
  admin_email: string;
  profile_id: string | null;
  action: string;
  detail: string | null;
  created_at: string;
}

export function AdminDashboard({
  overview,
  audit = null,
  applyHosts = null,
  flyers = null,
  nowIso = new Date().toISOString(),
}: {
  overview: AdminOverview;
  audit?: AdminAuditRow[] | null;
  applyHosts?: ApplyHostRow[] | null;
  /** Every property flyer; null when it could not be read. */
  flyers?: AdminFlyerList | null;
  nowIso?: string;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const { totals } = overview;

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return overview.rows.filter((row) => {
      if (filter !== 'all' && row.status !== filter) return false;
      if (!needle) return true;
      return [row.slug, row.name, row.accountEmail, row.profileEmail, row.nmlsId, row.company]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [overview.rows, filter, query]);

  async function editAs(row: AdminProfileRow) {
    setBusy(`${row.id}:act`);
    setMessage(null);
    try {
      const response = await fetch('/api/admin/act-as', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_id: row.id }),
      });
      const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; redirect?: string };
      if (response.ok && json.ok) {
        window.location.assign(json.redirect ?? '/lo/edit');
        return;
      }
      setMessage({ tone: 'warn', text: json.error ?? 'Could not open that page.' });
    } catch {
      setMessage({ tone: 'warn', text: 'Could not open that page.' });
    }
    setBusy(null);
  }

  async function review(row: AdminProfileRow, action: NmlsReviewAction) {
    setBusy(`${row.id}:${action}`);
    setMessage(null);
    try {
      const response = await fetch('/api/admin/nmls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_id: row.id, action }),
      });
      const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && json.ok) {
        window.location.reload();
        return;
      }
      setMessage({ tone: 'warn', text: json.error ?? 'That change did not save.' });
    } catch {
      setMessage({ tone: 'warn', text: 'That change did not save.' });
    }
    setBusy(null);
  }

  async function remove(row: AdminProfileRow) {
    setBusy(`${row.id}:delete`);
    setMessage(null);
    try {
      const response = await fetch('/api/admin/delete-lo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_id: row.id }),
      });
      const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && json.ok) {
        window.location.reload();
        return;
      }
      setMessage({ tone: 'warn', text: json.error ?? 'The delete did not save.' });
    } catch {
      setMessage({ tone: 'warn', text: 'The delete did not save.' });
    }
    setConfirmDelete(null);
    setBusy(null);
  }

  return (
    <Box sx={{ bgcolor: editorColors.bg, minHeight: '100vh', px: { xs: 2, sm: 3 }, py: 3, color: editorColors.ink }}>
      <Box component="h1" sx={{ fontSize: 26, fontWeight: 800, m: 0 }}>
        Dett.io admin
      </Box>
      <Box sx={{ color: editorColors.muted, mb: 2 }}>Every loan officer page. Visits and leads are the last 30 days.</Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)', lg: 'repeat(6, 1fr)' }, gap: 1.25, mb: 2.5 }}>
        <Stat label="Pages" value={totals.pages} />
        <Stat label="Waiting on you" value={totals.pendingAuthorization} />
        <Stat label="Live" value={totals.live} />
        <Stat label="Signups, 30 days" value={totals.signups30} />
        <Stat label="Paid / free / ended" value={`${totals.paid} / ${totals.free} / ${totals.lapsed}`} />
        <Stat label="Total paid" value={money(totals.paidCents)} />
        <Stat label="Credit balances" value={money(totals.creditCents)} />
        <Box component="a" href="#flyers" sx={{ textDecoration: 'none', color: 'inherit' }}>
          <Stat label="Flyers (see list)" value={flyers ? `${totals.flyers} / ${flyers.totals.active} live` : totals.flyers} />
        </Box>
        <Stat label="Views, 30 days" value={totals.views30} />
        <Stat label="Leads, 30 days" value={totals.leads30} />
      </Box>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        <Box
          component="select"
          aria-label="Filter by status"
          value={filter}
          onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setFilter(event.target.value as Filter)}
          sx={{ ...editorInputSx, width: 240, height: 40 }}
        >
          <option value="all">All statuses</option>
          {(Object.keys(STATUS_LABEL) as LoPageStatus[]).map((status) => (
            <option key={status} value={status}>
              {STATUS_LABEL[status]}
            </option>
          ))}
        </Box>
        <Box
          component="input"
          type="search"
          aria-label="Search pages"
          placeholder="Search name, email, NMLS ID, slug"
          value={query}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
          sx={{ ...editorInputSx, width: 320, maxWidth: '100%', height: 40 }}
        />
      </Box>
      {message ? <Note tone={message.tone}>{message.text}</Note> : null}

      <Box sx={{ overflowX: 'auto', bgcolor: '#fff', border: `1px solid ${editorColors.line}`, borderRadius: '8px', mt: 1.5 }}>
        <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              {['Page', 'Account', 'NMLS ID', 'Status', 'Plan', 'Paid', 'Credit', 'Flyers', 'Calcs', 'Views', 'Leads', 'States', 'Signed up', 'NMLS review', 'Support'].map(
                (label) => (
                  <Box component="th" key={label} sx={{ ...cellSx, textAlign: 'left', fontWeight: 700, bgcolor: editorColors.bg }}>
                    {label}
                  </Box>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <Box component="td" sx={cellSx}>
                  <Box sx={{ fontWeight: 600 }}>{row.name ?? '(no name)'}</Box>
                  <Box component="a" href={`/lo/${row.slug}`} target="_blank" rel="noopener" sx={{ color: editorColors.blue }}>
                    /lo/{row.slug}
                  </Box>
                  {row.company ? <Box sx={{ color: editorColors.muted }}>{row.company}</Box> : null}
                </Box>
                <Box component="td" sx={cellSx}>
                  <Box>{row.accountEmail ?? '-'}</Box>
                  {row.profileEmail && row.profileEmail !== row.accountEmail ? (
                    <Box sx={{ color: editorColors.muted }}>Page: {row.profileEmail}</Box>
                  ) : null}
                </Box>
                <Box component="td" sx={cellSx}>
                  {row.nmlsId ? (
                    <Box
                      component="a"
                      href={`https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/${encodeURIComponent(row.nmlsId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{ color: editorColors.blue }}
                    >
                      {row.nmlsId}
                    </Box>
                  ) : (
                    '-'
                  )}
                  <Box sx={{ color: editorColors.muted }}>{row.approved ? 'Approved' : (row.checkResult ?? 'Not reviewed')}</Box>
                </Box>
                <Box component="td" sx={cellSx}>
                  {STATUS_LABEL[row.status]}
                  {row.published ? null : <Box sx={{ color: editorColors.muted }}>Not published</Box>}
                </Box>
                <Box component="td" sx={cellSx}>
                  {plan(row)}
                </Box>
                <Box component="td" sx={cellSx}>
                  {money(row.paidCents)}
                </Box>
                <Box component="td" sx={cellSx}>
                  {money(row.creditCents)}
                </Box>
                <Box component="td" sx={cellSx}>
                  {row.flyers}
                  <Box sx={{ color: editorColors.muted }}>{row.freeFlyersUsed} free used</Box>
                </Box>
                <Box component="td" sx={cellSx}>
                  {row.calculators}
                </Box>
                <Box component="td" sx={cellSx}>
                  {row.views30}
                </Box>
                <Box component="td" sx={cellSx}>
                  {row.leads30}
                </Box>
                <Box component="td" sx={{ ...cellSx, whiteSpace: 'normal', minWidth: 120 }}>
                  {row.states.join(', ') || '-'}
                  {row.temporaryAuthorityStates.length ? (
                    <Box sx={{ color: editorColors.muted }}>TA: {row.temporaryAuthorityStates.join(', ')}</Box>
                  ) : null}
                  {row.states.includes('NY') ? (
                    <Box sx={{ color: editorColors.muted }}>{row.newYorkConfirmedAt ? 'NY DFS: LO confirmed' : 'NY DFS: not confirmed'}</Box>
                  ) : null}
                  <AdminNmlsCompare states={row.states} temporaryStates={row.temporaryAuthorityStates} />
                </Box>
                <Box component="td" sx={cellSx}>
                  {day(row.createdAt)}
                </Box>
                <Box component="td" sx={cellSx}>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {!row.approved ? (
                      <FlowButton kind="primary" size="sm" disabled={busy !== null || !row.nmlsId} onClick={() => review(row, 'approve')}>
                        Approve
                      </FlowButton>
                    ) : null}
                    {!row.approved && row.checkResult !== 'rejected' ? (
                      <FlowButton kind="secondary" size="sm" disabled={busy !== null} onClick={() => review(row, 'reject')}>
                        Reject
                      </FlowButton>
                    ) : null}
                    {row.approved ? (
                      <FlowButton kind="secondary" size="sm" disabled={busy !== null} onClick={() => review(row, 'revoke')}>
                        Revoke
                      </FlowButton>
                    ) : null}
                  </Box>
                </Box>
                <Box component="td" sx={cellSx}>
                  <FlowButton
                    kind="secondary"
                    size="sm"
                    disabled={busy !== null || !row.hasOwner}
                    title={row.hasOwner ? 'Open the editor as this loan officer. Every save is logged.' : 'This page has no owner account.'}
                    onClick={() => editAs(row)}
                  >
                    Edit as LO
                  </FlowButton>
                  {confirmDelete === row.id ? (
                    <Box sx={{ mt: 0.75, whiteSpace: 'normal', maxWidth: 220 }}>
                      <Box sx={{ color: editorColors.muted, fontSize: 12.5, mb: 0.5 }}>
                        Takes the page and its flyers down for good and removes them from this list.
                        {row.tier === 'paid' ? ' The Stripe subscription is canceled now, with no refund.' : ''}
                      </Box>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <FlowButton kind="primary" size="sm" disabled={busy !== null} onClick={() => remove(row)}>
                          Yes, delete
                        </FlowButton>
                        <FlowButton kind="secondary" size="sm" disabled={busy !== null} onClick={() => setConfirmDelete(null)}>
                          Keep
                        </FlowButton>
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ mt: 0.75 }}>
                      <FlowButton
                        kind="secondary"
                        size="sm"
                        disabled={busy !== null}
                        title="Delete this loan officer, their page and their flyers."
                        onClick={() => setConfirmDelete(row.id)}
                      >
                        Delete LO
                      </FlowButton>
                    </Box>
                  )}
                </Box>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <Box component="td" colSpan={15} sx={{ ...cellSx, color: editorColors.muted }}>
                  No pages match.
                </Box>
              </tr>
            ) : null}
          </tbody>
        </Box>
      </Box>

      <Box component="h2" id="flyers" sx={{ fontSize: 18, fontWeight: 700, mt: 4, mb: 1 }}>
        Property flyers
      </Box>
      {flyers === null ? (
        <Note tone="warn">The flyer list could not be read. Reload to try again.</Note>
      ) : (
        <AdminFlyers list={flyers} nowIso={nowIso} />
      )}

      <Box component="h2" sx={{ fontSize: 18, fontWeight: 700, mt: 4, mb: 1 }}>
        Company apply hosts
      </Box>
      <AdminApplyHosts hosts={applyHosts} />

      <Box component="h2" sx={{ fontSize: 18, fontWeight: 700, mt: 4, mb: 1 }}>
        Support log
      </Box>
      <Box sx={{ color: editorColors.muted, fontSize: 13, mb: 1 }}>
        Every Edit as LO session, every save made as an LO, and every action that was refused. Newest first.
      </Box>
      {audit === null ? (
        <Note tone="info">The support log is not set up yet. Paste lib/supabase/lo-admin-audit.sql in Supabase.</Note>
      ) : audit.length === 0 ? (
        <Box sx={{ color: editorColors.muted, fontSize: 14 }}>Nothing logged yet.</Box>
      ) : (
        <Box sx={{ overflowX: 'auto', bgcolor: '#fff', border: `1px solid ${editorColors.line}`, borderRadius: '8px' }}>
          <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%' }}>
            <tbody>
              {audit.map((entry) => {
                const page = overview.rows.find((row) => row.id === entry.profile_id);
                return (
                  <tr key={entry.id}>
                    <Box component="td" sx={cellSx}>{new Date(entry.created_at).toISOString().replace('T', ' ').slice(0, 16)}</Box>
                    <Box component="td" sx={cellSx}>{entry.admin_email}</Box>
                    <Box component="td" sx={cellSx}>{page ? `/lo/${page.slug}` : (entry.detail ?? '-')}</Box>
                    <Box component="td" sx={cellSx}>{entry.action}</Box>
                  </tr>
                );
              })}
            </tbody>
          </Box>
        </Box>
      )}
    </Box>
  );
}
