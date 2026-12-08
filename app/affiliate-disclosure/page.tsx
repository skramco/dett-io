'use client';

import {
  Box,
  Container,
  Typography,
  Stack,
} from '@mui/material';
import { Header } from '@/components/mui/Header';
import { Footer } from '@/components/mui/Footer';

export default function AffiliateDisclosurePage() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <Box component="main" sx={{ flex: 1 }}>
        <Box
          sx={{
            pt: { xs: 6, md: 8 },
            pb: { xs: 6, md: 8 },
            bgcolor: 'grey.100',
            borderBottomLeftRadius: '12px',
            borderBottomRightRadius: '12px',
          }}
        >
          <Container maxWidth="md">
            <Typography variant="h1" component="h1" sx={{ fontSize: { xs: 36, md: 48 } }}>
              Affiliate Disclosure
            </Typography>
          </Container>
        </Box>

        <Container
          maxWidth="md"
          sx={{
            py: { xs: 6, md: 8 },
            '& h2': { fontSize: { xs: 22, md: 26 }, fontWeight: 700, mt: 5, mb: 1.5 },
            '& p': { fontSize: '1rem', lineHeight: 1.8, color: 'text.secondary', mb: 2 },
            '& a': { color: 'inherit' },
          }}
        >
          <Stack spacing={0}>
            <p>Dett.io is a free set of mortgage calculators and guides published by Knowe LLC. Some pages include links to products and services from other companies. If you click a link marked &apos;paid link&apos; and sign up or buy, Knowe LLC may earn a commission or fee. We do not make loans on this site, and the calculators do not depend on these offers. Offers shown are advertising. Rates, terms and availability come from the company offering them, and you should read their terms before you decide.</p>
            <p>Offers on this page are advertising only and are separate from any mortgage services offered by Dett.io&apos;s owners or their mortgage businesses.</p>
            <p>
              <a href="/privacy">Privacy Policy</a>
            </p>
          </Stack>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
}
