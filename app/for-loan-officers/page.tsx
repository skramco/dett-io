'use client';

import Link from 'next/link';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowForward,
  Email,
  IosShare,
  Palette,
  Phone,
  VerifiedUser,
} from '@mui/icons-material';
import { Footer } from '@/components/mui/Footer';
import { Header } from '@/components/mui/Header';
import {
  LO_SUPPLIED_STATE_NOTE,
  NOT_A_COMMITMENT_LINE,
  TECHNOLOGY_LINE,
} from '@/lib/lo/compliance';

const dottedBackground = {
  backgroundImage: 'radial-gradient(circle, #D1D5DB 1px, transparent 1px)',
  backgroundSize: '24px 24px',
};

const steps = [
  {
    title: 'Sign in and claim your link',
    body: 'Sign in and claim a public link such as dett.io/lo/your-name.',
  },
  {
    title: 'Add your profile and pick calculators',
    body: 'Add your profile, licensing, and brand color, then pick the calculators borrowers see.',
  },
  {
    title: 'Get NMLS-verified and publish',
    body: 'Pages publish only after NMLS verification. Until then, the page stays private.',
  },
];

const included = [
  {
    title: 'Your photo, logo and brand color',
    body: 'Borrowers see the photo, logo, and brand color you add.',
    icon: <Palette />,
  },
  {
    title: 'Call, Email and Get pre-approved buttons',
    body: 'Call and Email use the contact details you add. Get pre-approved opens a link you provide. It is not an approval or a commitment to lend.',
    icon: <Phone />,
  },
  {
    title: 'Save and share for borrowers',
    body: 'Borrowers can save or share their calculator results from your page.',
    icon: <IosShare />,
  },
  {
    title: 'Opt-in lead delivery by email',
    body: 'A borrower can opt in to email their results to you. Nothing is sent unless they choose to.',
    icon: <Email />,
  },
  {
    title: 'Embeddable "Powered by Dett.io"',
    body: 'A small Powered by Dett.io credit stays on the page and on results a borrower saves or shares.',
    icon: <VerifiedUser />,
  },
];

function PageActions({ align }: { align: 'flex-start' | 'center' }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ alignItems: { xs: 'stretch', sm: align }, justifyContent: align }}
    >
      <Button
        component={Link}
        href="/lo/start"
        variant="contained"
        size="large"
        endIcon={<ArrowForward />}
      >
        Create your page
      </Button>
      <Button
        component={Link}
        href="/lo/casey-rivera"
        variant="outlined"
        size="large"
        sx={{
          borderColor: 'grey.300',
          color: 'text.primary',
          bgcolor: 'background.paper',
          '&:hover': {
            borderColor: 'primary.main',
            bgcolor: 'background.paper',
          },
        }}
      >
        See an example
      </Button>
    </Stack>
  );
}

export default function ForLoanOfficersPage() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <Box component="main" sx={{ flex: 1 }}>
        <Box
          sx={{
            position: 'relative',
            pt: { xs: 8, md: 12 },
            pb: { xs: 8, md: 12 },
            bgcolor: 'grey.100',
            borderBottomLeftRadius: { xs: 24, md: 40 },
            borderBottomRightRadius: { xs: 24, md: 40 },
            ...dottedBackground,
            overflow: 'hidden',
          }}
        >
          <Container maxWidth="lg">
            <Grid container spacing={4} alignItems="center">
              <Grid size={{ xs: 12, md: 7 }}>
                <Stack spacing={3} alignItems={{ xs: 'center', md: 'flex-start' }} textAlign={{ xs: 'center', md: 'left' }}>
                  <Chip
                    label="For loan officers"
                    variant="outlined"
                    sx={{
                      px: 1,
                      py: 2.25,
                      bgcolor: 'background.paper',
                      '& .MuiChip-label': { fontWeight: 600 },
                    }}
                  />
                  <Typography variant="h1" component="h1" sx={{ fontSize: { xs: 34, sm: 44, md: 52 }, maxWidth: 680 }}>
                    A co-branded page of free,{' '}
                    <Box component="span" sx={{ color: 'primary.main' }}>
                      affordability-first
                    </Box>{' '}
                    mortgage calculators
                  </Typography>
                  <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400, maxWidth: 560 }}>
                    Your page lives at dett.io/lo/your-name. Borrowers run the math there, with your name and branding on the page.
                  </Typography>
                  <Box
                    sx={{
                      px: 1.5,
                      py: 0.75,
                      borderRadius: 999,
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider',
                      fontFamily: 'monospace',
                      fontSize: 14,
                      color: 'text.primary',
                    }}
                  >
                    dett.io/lo/your-name
                  </Box>
                  <PageActions align="flex-start" />
                  <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520 }}>
                    {TECHNOLOGY_LINE}
                  </Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
                <Card sx={{ borderRadius: 4, boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }} aria-hidden>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      dett.io/lo/your-name
                    </Typography>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 2, mb: 2.5 }}>
                      <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>YN</Avatar>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                          Your name
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Loan officer
                        </Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                      {['Call', 'Email', 'Get pre-approved'].map((label) => (
                        <Box
                          key={label}
                          sx={{
                            px: 1.25,
                            py: 0.75,
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: 'divider',
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {label}
                        </Box>
                      ))}
                    </Stack>
                    <Box sx={{ mt: 2.5, p: 2, borderRadius: 2, bgcolor: 'grey.50' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Affordability
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Estimate for illustration. Not a loan offer or a commitment to lend.
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Container>
        </Box>

        <Box component="section" id="how-it-works" aria-labelledby="how-it-works-heading" sx={{ py: { xs: 8, md: 12 } }}>
          <Container maxWidth="lg">
            <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 6 }, maxWidth: 640 }}>
              <Typography id="how-it-works-heading" variant="h2" component="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
                How it works
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Three steps from sign-in to a public page.
              </Typography>
            </Stack>
            <Grid container spacing={3}>
              {steps.map((step, index) => (
                <Grid key={step.title} size={{ xs: 12, md: 4 }}>
                  <Card sx={{ height: '100%', p: 1 }}>
                    <CardContent>
                      <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', fontWeight: 700, mb: 2 }}>
                        {index + 1}
                      </Avatar>
                      <Typography variant="h4" component="h3" gutterBottom>
                        {step.title}
                      </Typography>
                      <Typography variant="body1" color="text.secondary">
                        {step.body}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        <Box component="section" id="included" aria-labelledby="included-heading" sx={{ py: { xs: 8, md: 12 }, bgcolor: 'grey.50' }}>
          <Container maxWidth="lg">
            <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 6 }, maxWidth: 680 }}>
              <Typography id="included-heading" variant="h2" component="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
                What&apos;s included
              </Typography>
              <Typography variant="body1" color="text.secondary">
                The loan officer page includes the pieces below. Calculators on the page stay free for borrowers.
              </Typography>
            </Stack>
            <Grid container spacing={3}>
              {included.map((item) => (
                <Grid key={item.title} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Card sx={{ height: '100%', p: 1 }}>
                    <CardContent>
                      <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', mb: 2 }}>
                        {item.icon}
                      </Avatar>
                      <Typography variant="h4" component="h3" gutterBottom>
                        {item.title}
                      </Typography>
                      <Typography variant="body1" color="text.secondary">
                        {item.body}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        {/* ENG-612: add the live monthly price in this section. No figures until that ticket ships. */}
        <Box
          component="section"
          id="pricing"
          data-pricing-slot="ENG-612"
          aria-labelledby="pricing-heading"
          sx={{ py: { xs: 8, md: 10 } }}
        >
          <Container maxWidth="md">
            <Box
              sx={{
                p: { xs: 3, md: 5 },
                borderRadius: 4,
                border: '2px dashed',
                borderColor: 'grey.400',
                bgcolor: 'grey.50',
                textAlign: 'center',
              }}
            >
              <Typography id="pricing-heading" variant="h2" component="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
                Simple monthly plan
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5, maxWidth: 520, mx: 'auto' }}>
                Your loan officer page is a simple monthly plan. Pricing will be posted in this section.
              </Typography>
            </Box>
          </Container>
        </Box>

        <Box component="section" id="compliance" aria-labelledby="compliance-heading" sx={{ py: { xs: 8, md: 12 }, bgcolor: 'grey.50' }}>
          <Container maxWidth="md">
            <Typography id="compliance-heading" variant="h2" component="h2" sx={{ fontSize: { xs: 32, md: 40 }, mb: 2 }}>
              Compliance
            </Typography>
            <Stack spacing={2}>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.8 }}>
                Pages publish only after NMLS verification.
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.8 }}>
                {LO_SUPPLIED_STATE_NOTE}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.8 }}>
                {TECHNOLOGY_LINE}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.8 }}>
                For licensing information, go to{' '}
                <Box
                  component="a"
                  href="https://www.nmlsconsumeraccess.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ color: 'primary.main' }}
                >
                  NMLS Consumer Access
                </Box>
                .
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.8 }}>
                {NOT_A_COMMITMENT_LINE}
              </Typography>
            </Stack>
          </Container>
        </Box>

        <Box sx={{ py: { xs: 8, md: 10 } }}>
          <Container maxWidth="md">
            <Stack spacing={3} alignItems="center" textAlign="center">
              <Typography variant="h2" component="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
                Create your loan officer page
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 520 }}>
                Claim your link, add your profile, and publish after NMLS verification.
              </Typography>
              <PageActions align="center" />
            </Stack>
          </Container>
        </Box>
      </Box>

      <Footer />
    </Box>
  );
}
