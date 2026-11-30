'use client';

import { Box, Container, Typography } from '@mui/material';
import { LoPageProvider } from '@/lib/lo/loPageContext';
import type { PublicLoProfile } from '@/lib/lo/publicProfile';
import { LoThemeProvider } from './LoThemeProvider';
import { ProfileHeader } from './ProfileHeader';

export function LoPageShell({ profile }: { profile: PublicLoProfile }) {
  return (
    <LoThemeProvider primary={profile.primaryColor}>
      <LoPageProvider>
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
          <ProfileHeader profile={profile} />
          <Container component="main" maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, flex: 1 }}>
            <Box
              data-lo-calculators
              sx={{
                px: { xs: 2, md: 3 },
                py: { xs: 3, md: 4 },
                borderRadius: 2,
                border: '1px dashed',
                borderColor: 'divider',
                bgcolor: 'grey.50',
              }}
            >
              <Typography component="h2" variant="h2" sx={{ fontSize: { xs: 22, md: 28 }, mb: 1 }}>
                Calculators
              </Typography>
              <Typography color="text.secondary">
                Calculator tabs for this page will appear here. Figures on those tools are estimates you enter, not a
                rate quote or a loan offer.
              </Typography>
            </Box>
          </Container>
          <Box
            component="footer"
            data-lo-compliance
            sx={{ borderTop: '1px solid', borderColor: 'divider', py: 3 }}
          >
            <Container maxWidth="lg">
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.7 }}>
                Estimates only. A rate, an approval, and a closing date come from a full application with a lender.
              </Typography>
            </Container>
          </Box>
        </Box>
      </LoPageProvider>
    </LoThemeProvider>
  );
}
