'use client';

import { Box } from '@mui/material';
import { useState } from 'react';
import { FlowButton, editorColors } from '@/components/lo/editor/ui';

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
