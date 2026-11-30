'use client';

import { Box, Container, Typography } from '@mui/material';
import { DraftPreviewBanner } from '@/components/lo/DraftPreviewBanner';
import { LoCalculatorWorkspace } from '@/components/lo/LoCalculatorWorkspace';
import { LoComplianceFooter } from '@/components/lo/LoComplianceFooter';
import { LoShellIllustrationLabel } from '@/components/lo/LoIllustrationLabel';
import { ProfileHeader } from '@/components/lo/ProfileHeader';
import { EmbedThemeProvider } from '@/components/mui/EmbedThemeProvider';
import type { PublicLoProfile } from '@/lib/lo/display';
import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { LoPageProvider } from '@/lib/lo/pageContext';
import { DEFAULT_EMBED_APPEARANCE } from '@/lib/embed/options';

export function LoPageView({
  profile,
  picks,
  preview = false,
}: {
  profile: PublicLoProfile;
  picks: readonly LoPickInput[];
  preview?: boolean;
}) {
  const appearance = {
    ...DEFAULT_EMBED_APPEARANCE,
    primary: profile.primaryColor,
  };

  return (
    <LoPageProvider profile={profile}>
      <EmbedThemeProvider appearance={appearance}>
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
          {preview ? <DraftPreviewBanner /> : null}
          <ProfileHeader profile={profile} />

          <Box component="main" sx={{ flex: 1 }}>
            <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
              <Typography variant="h2" component="h2" sx={{ fontSize: { xs: 22, md: 28 }, mb: 1.5 }}>
                Calculators
              </Typography>
              <LoShellIllustrationLabel profile={profile} />
              <Box
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  px: { xs: 2, md: 3 },
                  py: { xs: 2.5, md: 3 },
                  bgcolor: 'background.paper',
                }}
              >
                <Typography color="text.secondary">
                  Estimates only. Not a loan offer, pre-approval, or commitment to lend.
                </Typography>
              </Box>
              <LoCalculatorWorkspace picks={picks} />
            </Container>
          </Box>

          <LoComplianceFooter profile={profile} />
        </Box>
      </EmbedThemeProvider>
    </LoPageProvider>
  );
}
