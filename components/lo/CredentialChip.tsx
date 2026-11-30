'use client';

import { Box } from '@mui/material';

export function CredentialChip({
  label,
  value,
  href,
}: {
  label: string;
  value?: string;
  href?: string;
}) {
  const accessible = value ? `${label} ${value}` : label;
  const sx = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0.75,
    bgcolor: '#fff',
    border: '1px solid',
    borderColor: 'divider',
    borderRadius: '4px',
    px: 1.25,
    py: 0.5,
    fontSize: 12.5,
    lineHeight: 1.4,
    color: 'text.primary',
    textDecoration: href ? 'underline' : 'none',
    textUnderlineOffset: '3px',
    whiteSpace: 'nowrap',
  } as const;

  const content = (
    <>
      <span>{label}</span>
      {value ? <Box component="b" sx={{ fontWeight: 600 }}>{value}</Box> : null}
    </>
  );

  if (href) {
    return (
      <Box
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${accessible} on NMLS Consumer Access`}
        sx={sx}
      >
        {content}
      </Box>
    );
  }

  return (
    <Box component="span" sx={sx}>
      {content}
    </Box>
  );
}
