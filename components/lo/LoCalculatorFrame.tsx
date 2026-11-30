'use client';

import { Box, Container } from '@mui/material';
import type { ReactNode } from 'react';
import { calculatorBodySx } from '@/components/mui/calculator/calculatorBodySx';

/**
 * Calculator body for a loan officer page.
 * Site header, footer, related calculators, and embed attribution stay out.
 */
export function LoCalculatorFrame({
  children,
  assumptions,
  math,
  disclaimer,
}: {
  children: ReactNode;
  assumptions?: ReactNode;
  math?: ReactNode;
  disclaimer?: ReactNode;
}) {
  return (
    <Box sx={{ minHeight: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      {assumptions}
      <Box component="main" sx={{ flex: 1 }}>
        <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
          <Box sx={calculatorBodySx(16)}>
            <Box data-pdf-capture>{children}</Box>
          </Box>
        </Container>
        {math}
      </Box>
      {disclaimer}
    </Box>
  );
}
