'use client';

import { Box } from '@mui/material';
import { useState, type ChangeEvent } from 'react';
import { FlowButton, editorColors } from '@/components/lo/editor/ui';
import { NMLS_PASTE_MAX, compareNmlsStates, parseNmlsLicensePaste } from '@/lib/lo/nmlsPaste';

/**
 * Approval aid in /admin: paste the LO's NMLS licenses table (opened from the
 * NMLS ID link) and see how it compares with the states on their page.
 * Read-only: it changes nothing on the profile. Use "Edit as LO" to fix states.
 */
export function AdminNmlsCompare({ states, temporaryStates }: { states: string[]; temporaryStates: string[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReturnType<typeof check> | null>(null);

  function check() {
    const rows = parseNmlsLicensePaste(text);
    return { rows, ...compareNmlsStates(states, temporaryStates, rows) };
  }

  if (!open) {
    return (
      <FlowButton kind="text" size="sm" type="button" onClick={() => setOpen(true)} sx={{ mt: 0.5, px: 0 }}>
        Check vs NMLS
      </FlowButton>
    );
  }
  return (
    <Box sx={{ mt: 0.75, minWidth: 220 }}>
      <Box
        component="textarea"
        value={text}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setText(event.target.value.slice(0, NMLS_PASTE_MAX))}
        placeholder="Paste the NMLS licenses table"
        aria-label="Pasted NMLS licenses"
        rows={4}
        sx={{ width: '100%', font: 'inherit', fontSize: 12, p: 0.75, border: '1px solid #D5D9E0', borderRadius: '6px' }}
      />
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <FlowButton kind="secondary" size="sm" type="button" disabled={!text.trim()} onClick={() => setResult(check())}>
          Compare
        </FlowButton>
        <FlowButton kind="text" size="sm" type="button" onClick={() => { setOpen(false); setText(''); setResult(null); }}>
          Close
        </FlowButton>
      </Box>
      {result ? (
        <Box role="status" sx={{ mt: 0.5, fontSize: 12.5 }}>
          {result.rows.length === 0 ? (
            <Box sx={{ color: '#9A3412' }}>No state licenses found in that text.</Box>
          ) : (
            <>
              <Box>
                NMLS active:{' '}
                {result.rows
                  .filter((row) => row.active)
                  .map((row) => `${row.code}${row.temporaryAuthority ? ' (TA)' : ''}${row.licenseNumber ? ` #${row.licenseNumber}` : ''}`)
                  .join(', ') || 'none'}
              </Box>
              {result.missingOnNmls.length ? (
                <Box sx={{ color: '#9A3412' }}>On page but not active on NMLS: {result.missingOnNmls.join(', ')}</Box>
              ) : null}
              {result.notSelected.length ? (
                <Box sx={{ color: editorColors.muted }}>Active on NMLS, not on page: {result.notSelected.join(', ')}</Box>
              ) : null}
              {result.temporaryMismatch.length ? (
                <Box sx={{ color: '#9A3412' }}>Temporary authority differs: {result.temporaryMismatch.join(', ')}</Box>
              ) : null}
              {!result.missingOnNmls.length && !result.temporaryMismatch.length ? (
                <Box sx={{ color: '#166534' }}>Every state on the page is active on NMLS.</Box>
              ) : null}
            </>
          )}
        </Box>
      ) : null}
    </Box>
  );
}
