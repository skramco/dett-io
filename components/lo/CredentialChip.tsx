'use client';

import Chip from '@mui/material/Chip';

export function CredentialChip({ label, href }: { label: string; href?: string }) {
  const sx = {
    fontWeight: 600,
    bgcolor: 'background.paper',
    borderColor: 'brand.tint2',
  } as const;

  if (href) {
    return (
      <Chip
        label={label}
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        clickable
        variant="outlined"
        aria-label={`${label} on NMLS Consumer Access`}
        sx={{ ...sx, textDecoration: 'underline', textUnderlineOffset: '3px' }}
      />
    );
  }

  return <Chip label={label} variant="outlined" sx={sx} />;
}
