'use client';

import { Box, Container, Typography } from '@mui/material';
import { ProfileHeader } from '@/components/lo/ProfileHeader';
import { EmbedThemeProvider } from '@/components/mui/EmbedThemeProvider';
import type { PublicLoProfile } from '@/lib/lo/display';
import { LoPageProvider } from '@/lib/lo/pageContext';
import { DEFAULT_EMBED_APPEARANCE } from '@/lib/embed/options';

export function LoPageView({ profile }: { profile: PublicLoProfile }) {
  const appearance = {
    ...DEFAULT_EMBED_APPEARANCE,
    primary: profile.primaryColor,
  };

  return (
    <LoPageProvider>
      <EmbedThemeProvider appearance={appearance}>
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
          <ProfileHeader profile={profile} />

          <Box component="main" sx={{ flex: 1 }}>
            <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
              <Typography variant="h2" component="h2" sx={{ fontSize: { xs: 22, md: 28 }, mb: 1.5 }}>
                Calculators
              </Typography>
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
            </Container>
          </Box>

          <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', py: 3 }}>
            <Container maxWidth="lg">
              <Typography variant="caption" color="text.secondary">
                Estimates only. Not a loan offer or a commitment to lend.
              </Typography>
            </Container>
          </Box>
        </Box>
      </EmbedThemeProvider>
    </LoPageProvider>
  );
}
