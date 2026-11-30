'use client';

import { Box, Container } from '@mui/material';
import type { ReactNode } from 'react';
import { LoIllustrationLabel } from '@/components/lo/LoIllustrationLabel';
import { calculatorBodySx } from '@/components/mui/calculator/calculatorBodySx';
import { useLoPageProfile, useRetainLoIllustrationLabel } from '@/lib/lo/pageContext';

/**
 * Calculator body for a loan officer page.
 * Site header, footer, related calculators, and embed attribution stay out.
 */
export function LoCalculatorFrame({
  children,
  calculatorSlug,
  assumptions,
  math,
  disclaimer,
}: {
  children: ReactNode;
  calculatorSlug?: string;
  assumptions?: ReactNode;
  math?: ReactNode;
  disclaimer?: ReactNode;
}) {
  const profile = useLoPageProfile();
  useRetainLoIllustrationLabel(profile !== null);

  return (
    <Box sx={{ minHeight: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      {assumptions}
      <Box component="main" sx={{ flex: 1 }}>
        <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
          <Box sx={calculatorBodySx(16)}>
            {profile ? (
              <LoIllustrationLabel profile={profile} calculatorSlug={calculatorSlug ?? null} />
            ) : null}
            <Box data-pdf-capture>{children}</Box>
          </Box>
        </Container>
        {math}
      </Box>
      {disclaimer}
    </Box>
  );
}
