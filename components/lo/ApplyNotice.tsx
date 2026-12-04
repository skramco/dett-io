'use client';

import { Box, Typography } from '@mui/material';
import type { ApplyButton } from '@/lib/lo/display';

/**
 * Notice under every apply button (header, talk strip, flyer). Body text color
 * and at least 14px. The pre-approval lead is bold, and 14pt (about 18.7px)
 * when Virginia is selected (10VAC5-160-60(C)(2)).
 */
export function ApplyNotice({ apply, id, align = 'center' }: { apply: ApplyButton; id?: string; align?: 'center' | 'left' }) {
  const { notice } = apply;
  return (
    <Typography
      id={id}
      component="p"
      data-apply-notice=""
      sx={{ m: 0, textAlign: align, fontSize: 14, lineHeight: 1.45, color: 'text.primary' }}
    >
      {notice.lead ? (
        <Box
          component="strong"
          data-apply-notice-lead=""
          sx={{ fontWeight: 700, fontSize: notice.large ? '14pt' : 14, display: notice.large ? 'block' : 'inline' }}
        >
          {notice.lead}
        </Box>
      ) : null}
      {notice.lead ? ' ' : null}
      {notice.text} <span data-apply-link-note="">{apply.linkNote}</span>
    </Typography>
  );
}
