'use client';

import { ReactNode } from 'react';
import { Box, Container, Typography } from '@mui/material';
import { ShowMeTheMath } from './calculator/ShowMeTheMath';

interface LoCalculatorBodyProps {
  children: ReactNode;
  assumptions?: string[];
  rateNote: string;
  calculatorSlug?: string;
  details?: Record<string, number | string>;
}

/**
 * Calculator body for /lo/[slug]. No site header, footer, related links,
 * Clozable promo, or embed attribution.
 */
export function LoCalculatorBody({
  children,
  assumptions,
  rateNote,
  calculatorSlug,
  details,
}: LoCalculatorBodyProps) {
  const lines = assumptions && assumptions.length > 0 ? [...assumptions, rateNote] : null;

  return (
    <Box data-calculator-chrome="lo" sx={{ display: 'flex', flexDirection: 'column' }}>
      {lines && (
        <Box
          sx={{
            px: { xs: 2, md: 3 },
            py: 1.25,
            bgcolor: 'grey.100',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5, display: 'block' }}>
            <strong>Assumptions:</strong> {lines.join(' · ')}
          </Typography>
        </Box>
      )}
      <Box data-pdf-capture>{children}</Box>
      {calculatorSlug && details && (
        <Container maxWidth="lg" sx={{ pb: 2 }}>
          <ShowMeTheMath calculatorSlug={calculatorSlug} details={details} />
        </Container>
      )}
    </Box>
  );
}
