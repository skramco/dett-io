'use client';

import { Box, Typography } from '@mui/material';
import { PROPERTY_FACTS_DISCLAIMER, listPropertyFactItems, type PropertyFacts } from '@/lib/rentcast/facts';

/** Presentational facts row. The server page loads facts and passes them in. */
export function PropertyFactsRow({ facts }: { facts: PropertyFacts | null }) {
  const items = listPropertyFactItems(facts);
  if (items.length === 0) return null;

  return (
    <Box component="section" aria-label="Property facts" sx={{ mt: 3 }}>
      <Box
        component="dl"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: { xs: 2, sm: 3 },
          m: 0,
        }}
      >
        {items.map((item) => (
          <Box key={item.id} sx={{ minWidth: 96 }}>
            <Typography component="dd" sx={{ m: 0, fontSize: { xs: 20, sm: 22 }, fontWeight: 700, lineHeight: 1.2 }}>
              {item.value}
            </Typography>
            <Typography component="dt" variant="caption" color="text.secondary">
              {item.label}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, maxWidth: 720 }}>
        {PROPERTY_FACTS_DISCLAIMER}
      </Typography>
    </Box>
  );
}
