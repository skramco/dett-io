'use client';

import { Box, Typography } from '@mui/material';
import { TrendingUp } from '@mui/icons-material';
import { useIsLoPage } from '@/lib/lo/pageContext';
import type { MarketRates } from '@/lib/rates/types';
import { rateKeysForCalculator, servedRateAttribution } from '@/lib/rates/servedRateLabel';

/**
 * Attribution line under a rate input. Shows the source and week of the rate
 * actually served: the live CSV week when /api/rates returns PMMS, otherwise
 * the stored week in defaultRates.ts. Renders for the static fallback too.
 * Calculators with no rate inputs render nothing.
 */
export function MarketRateNote({
  rates,
  calculatorSlug,
}: {
  rates: MarketRates | null;
  calculatorSlug: string;
}) {
  const onLoanOfficerPage = useIsLoPage();
  const attribution = servedRateAttribution({
    rates,
    rateKeys: rateKeysForCalculator(calculatorSlug),
  });
  // The Section 3 label already carries this source and week. A second short line would conflict.
  if (onLoanOfficerPage || !attribution) return null;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: -1.5 }}>
      <TrendingUp sx={{ fontSize: 14, color: '#6B7280' }} />
      <Typography variant="caption" sx={{ color: '#6B7280' }}>
        {attribution.text}
      </Typography>
    </Box>
  );
}
