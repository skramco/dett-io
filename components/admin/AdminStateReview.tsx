'use client';

import { Box } from '@mui/material';
import { useState } from 'react';
import { FlowButton, editorColors } from '@/components/lo/editor/ui';
import type { AdminProfileRow } from '@/lib/admin/admin';

function day(iso: string | null): string {
  if (!iso) return 'never';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'never' : date.toISOString().slice(0, 10);
}

async function post(body: Record<string, unknown>): Promise<string | null> {
  try {
    const response = await fetch('/api/admin/states', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return response.ok && json.ok ? null : (json.error ?? 'That change did not save.');
  } catch {
    return 'That change did not save.';
  }
}

/**
 * Per-state NMLS check (Dec 2026 review, A7). Tick only what NMLS Consumer
 * Access shows. A state counts once both boxes are ticked.
 */
export function AdminStateReview({ row }: { row: AdminProfileRow }) {
  const company = row.companyLegalName || 'the company';
  const [checks, setChecks] = useState(() =>
    row.states.map((code) => {
      const on = row.verifiedStates.includes(code);
      return { code, individual: on, company: on };
    }),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const failure = await post({ profile_id: row.id, ...body });
    if (!failure) {
      window.location.reload();
      return;
    }
    setError(failure);
    setBusy(false);
  }

  const toggle = (code: string, key: 'individual' | 'company') =>
    setChecks((current) => current.map((item) => (item.code === code ? { ...item, [key]: !item[key] } : item)));

  return (
    <Box data-admin-state-review={row.id} sx={{ minWidth: 300, whiteSpace: 'normal' }}>
      {checks.length === 0 ? <Box sx={{ color: editorColors.muted }}>No states</Box> : null}
      {checks.map((item) => (
        <Box key={item.code} sx={{ borderBottom: `1px dashed ${editorColors.line}`, py: 0.5 }}>
          <Box sx={{ fontWeight: 700 }}>
            {item.code}
            {row.temporaryAuthorityStates.includes(item.code) ? ' (TA)' : ''}
            {row.verifiedStates.includes(item.code) ? (
              <Box component="span" sx={{ color: editorColors.ok, fontWeight: 600, ml: 0.75 }}>verified</Box>
            ) : null}
          </Box>
          <Box component="label" sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-start', fontSize: 12.5 }}>
            <input type="checkbox" checked={item.individual} onChange={() => toggle(item.code, 'individual')} />
            <span>Individual license active and authorized to represent {company}</span>
          </Box>
          <Box component="label" sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-start', fontSize: 12.5 }}>
            <input type="checkbox" checked={item.company} onChange={() => toggle(item.code, 'company')} />
            <span>Company license active</span>
          </Box>
        </Box>
      ))}
      {checks.length ? (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.75 }}>
          <FlowButton kind="primary" size="sm" disabled={busy} onClick={() => run({ checks })}>
            Save states
          </FlowButton>
          <Box sx={{ color: editorColors.muted, fontSize: 12 }}>Last checked {day(row.statesCheckedAt)}</Box>
        </Box>
      ) : null}
      {row.newYorkRequestedAt || row.newYorkApprovedAt ? (
        <Box sx={{ mt: 1, fontSize: 12.5 }}>
          <Box sx={{ fontWeight: 700 }}>New York DFS website</Box>
          <Box sx={{ color: editorColors.muted }}>
            {row.newYorkApprovedAt
              ? `Approved ${day(row.newYorkApprovedAt)}`
              : `LO confirmed ${day(row.newYorkRequestedAt)}: "My company's New York DFS website authorization covers this dett.io page."`}
          </Box>
          <Box sx={{ mt: 0.5 }}>
            {row.newYorkApprovedAt ? (
              <FlowButton kind="secondary" size="sm" disabled={busy} onClick={() => run({ new_york: 'revoke' })}>
                Revoke New York
              </FlowButton>
            ) : (
              <FlowButton kind="primary" size="sm" disabled={busy} onClick={() => run({ new_york: 'approve' })}>
                Approve New York
              </FlowButton>
            )}
          </Box>
        </Box>
      ) : null}
      {error ? <Box role="alert" sx={{ color: editorColors.bad, fontSize: 12.5, mt: 0.5 }}>{error}</Box> : null}
    </Box>
  );
}

export interface ApplyHostRow {
  company_nmls_id: string;
  host: string;
}

/** Point-of-sale hosts allowlisted per company (A4). */
export function AdminApplyHosts({ hosts }: { hosts: ApplyHostRow[] | null }) {
  const [companyNmlsId, setCompanyNmlsId] = useState('');
  const [host, setHost] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(action: 'add' | 'remove', row: ApplyHostRow) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/apply-hosts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, company_nmls_id: row.company_nmls_id, host: row.host }),
      });
      const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && json.ok) {
        window.location.reload();
        return;
      }
      setError(json.error ?? 'That change did not save.');
    } catch {
      setError('That change did not save.');
    }
    setBusy(false);
  }

  if (hosts === null) return <Box sx={{ color: editorColors.muted, fontSize: 13 }}>Apply hosts are not set up yet. Run sql/7 in Supabase.</Box>;
  return (
    <Box>
      <Box sx={{ color: editorColors.muted, fontSize: 13, mb: 1 }}>
        An apply link on one of these hosts says it opens on the company&apos;s site, as if it were on the company domain. Add only hosts the company uses for its own application.
      </Box>
      {hosts.map((row) => (
        <Box key={`${row.company_nmls_id}:${row.host}`} sx={{ display: 'flex', gap: 1, alignItems: 'center', fontSize: 13, py: 0.25 }}>
          <span>
            Company NMLS {row.company_nmls_id}: {row.host}
          </span>
          <FlowButton kind="secondary" size="sm" disabled={busy} onClick={() => change('remove', row)}>
            Remove
          </FlowButton>
        </Box>
      ))}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
        <input aria-label="Company NMLS ID" placeholder="Company NMLS ID" value={companyNmlsId} onChange={(event) => setCompanyNmlsId(event.target.value)} />
        <input aria-label="Host" placeholder="apply.example.com" value={host} onChange={(event) => setHost(event.target.value)} />
        <FlowButton kind="primary" size="sm" disabled={busy} onClick={() => change('add', { company_nmls_id: companyNmlsId.trim(), host: host.trim() })}>
          Add host
        </FlowButton>
      </Box>
      {error ? <Box role="alert" sx={{ color: editorColors.bad, fontSize: 12.5, mt: 0.5 }}>{error}</Box> : null}
    </Box>
  );
}
