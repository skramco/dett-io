'use client';

import { Box } from '@mui/material';
import type { ReactNode } from 'react';
import { editorColors } from '@/components/lo/editor/ui';

export function LoTopBar({
  pageLabel,
  pill,
  actions,
  showLogo = true,
}: {
  showLogo?: boolean;
  pageLabel?: string;
  pill?: { text: string; tone: 'draft' | 'published' };
  actions?: ReactNode;
}) {
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 30,
        bgcolor: '#fff',
        borderBottom: `1px solid ${editorColors.line}`,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        height: { xs: 56, sm: 64 },
        px: { xs: '14px', sm: 3 },
      }}
    >
      {showLogo ? (
        <Box component="img" src="/logo.png" alt="Dett.io" sx={{ height: 28, width: 'auto', display: 'block' }} />
      ) : null}
      {pageLabel ? (
        <Box
          sx={{
            fontWeight: 700,
            fontSize: 15,
            ...(showLogo ? { borderLeft: `1px solid ${editorColors.line}`, pl: 2, ml: 0.5 } : {}),
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            '@media (max-width:860px)': { display: 'none' },
          }}
        >
          {pageLabel}
        </Box>
      ) : null}
      {pill ? (
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            borderRadius: '4px',
            px: '10px',
            py: '3px',
            fontSize: 12.5,
            fontWeight: 700,
            bgcolor: pill.tone === 'published' ? editorColors.okBg : '#EEF0F4',
            color: pill.tone === 'published' ? editorColors.ok : '#434A56',
            '&::before': {
              content: '""',
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: 'currentColor',
            },
            '@media (max-width:860px)': { display: 'none' },
          }}
        >
          {pill.text}
        </Box>
      ) : null}
      <Box sx={{ flex: 1 }} />
      {actions}
    </Box>
  );
}
