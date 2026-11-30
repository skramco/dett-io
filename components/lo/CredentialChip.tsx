'use client';

import { Box } from '@mui/material';
import type { ReactNode } from 'react';

const chipSx = {
  display: 'inline-flex',
  alignItems: 'center',
  px: 1.25,
  py: 0.5,
  borderRadius: 999,
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
  fontWeight: 600,
  fontSize: '0.8125rem',
  lineHeight: 1.4,
  textDecoration: 'none',
  maxWidth: '100%',
  '&:focus-visible': {
    outline: '2px solid',
    outlineColor: 'primary.main',
    outlineOffset: 2,
  },
} as const;

export function CredentialChip({
  children,
  href,
  ariaLabel,
}: {
  children: ReactNode;
  href?: string;
  ariaLabel?: string;
}) {
  if (href) {
    return (
      <Box
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        sx={{
          ...chipSx,
          color: 'primary.onWhite',
          '&:hover': { textDecoration: 'underline' },
        }}
      >
        {children}
      </Box>
    );
  }

  return (
    <Box component="span" sx={{ ...chipSx, color: 'text.primary' }}>
      {children}
    </Box>
  );
}
