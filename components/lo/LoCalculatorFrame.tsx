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
        <Box
          sx={{
            ...calculatorBodySx(16),
            '& .MuiPaper-root': {
              borderRadius: '22px',
              boxShadow: '0 1px 3px rgba(11,13,18,.08)',
              border: '1px solid',
              borderColor: 'divider',
            },
            '& .MuiOutlinedInput-root, & .MuiButton-root': {
              borderRadius: '12px',
            },
            '& input, & select': {
              borderRadius: '12px',
            },
            '@media (min-width:900px)': {
              '& [data-pdf-capture] > .MuiGrid-container': {
                flexWrap: 'nowrap',
                alignItems: 'flex-start',
              },
              '& [data-pdf-capture] > .MuiGrid-container > .MuiGrid-root:nth-of-type(1)': {
                flex: '1 1 auto !important',
                width: 'auto !important',
                maxWidth: 'none !important',
                minWidth: '0 !important',
              },
              '& [data-pdf-capture] > .MuiGrid-container > .MuiGrid-root:nth-of-type(2)': {
                flex: '0 0 420px !important',
                width: '420px !important',
                maxWidth: '420px !important',
                position: 'sticky',
                top: 16,
                alignSelf: 'flex-start',
              },
            },
          }}
        >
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
