'use client';

import { Box } from '@mui/material';
import type { ReactNode } from 'react';
import { LoIllustrationLabel } from '@/components/lo/LoIllustrationLabel';
import { calculatorBodySx } from '@/components/mui/calculator/calculatorBodySx';
import { useLoPageProfile, useRetainLoIllustrationLabel } from '@/lib/lo/pageContext';

/**
 * Calculator body for a loan officer page.
 * Site header, footer, related calculators, and embed attribution stay out.
 * The page shell already supplies the main landmark and content width.
 * The Section 3 label stays directly above the active calculator.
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
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {assumptions}
      <Box sx={{ flex: 1, pt: { xs: 2, md: 2.5 } }}>
        <Box sx={calculatorBodySx(16)}>
          {profile ? (
            <LoIllustrationLabel profile={profile} calculatorSlug={calculatorSlug ?? null} />
          ) : null}
          <Box data-pdf-capture>{children}</Box>
        </Box>
        {math}
      </Box>
      {disclaimer}
    </Box>
  );
}
