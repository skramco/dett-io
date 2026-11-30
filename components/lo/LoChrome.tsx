'use client';

import { Box } from '@mui/material';

/** Thin bar. The only Dett mark above the footer. */
export function LoChrome({ slug }: { slug: string }) {
  return (
    <Box component="div" sx={{ bgcolor: '#fff', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box
        sx={{
          maxWidth: 1160,
          mx: 'auto',
          px: { xs: 2, md: 3 },
          height: { xs: 34, sm: 40 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          fontSize: 12,
          color: 'text.secondary',
        }}
      >
        <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums', display: { xs: 'none', sm: 'inline' } }}>
          dett.io/lo/{slug}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, ml: { xs: 'auto', sm: 0 } }}>
          <span>Calculators by</span>
          <Box
            component="img"
            src="/logo.png"
            alt="Dett.io"
            sx={{ height: 14, width: 'auto', display: 'block', opacity: 0.85 }}
          />
        </Box>
      </Box>
    </Box>
  );
}
