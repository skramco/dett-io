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
  HomeWork,
  IosShare,
  Palette,
  Phone,
  QrCode2,
  VerifiedUser,
} from '@mui/icons-material';
import { Footer } from '@/components/mui/Footer';
import { Header } from '@/components/mui/Header';
import {
  LO_SUPPLIED_STATE_NOTE,
  NOT_A_COMMITMENT_LINE,
  TECHNOLOGY_LINE,
} from '@/lib/lo/compliance';
import {
  AUTO_RENEWAL_AGREE_LABEL,
  BASE_MONTH_DOLLARS,
  BASE_YEAR_DOLLARS,
  YEARLY_DISCOUNT_PERCENT,
  BRANDING_ADDON_NAME,
  BRANDING_ADDON_SUBLINE,
  CREDIT_POLICY_SENTENCE,
  FLYER_PRICE_SENTENCE,
  ON_EVERY_PLAN,
  SOLO_ORIGINATOR_ADDS,
  autoRenewalTerms,
  EXTRA_ALL_DOLLARS,
  EXTRA_CALCULATOR_CAP,
  EXTRA_EACH_DOLLARS,
  SOLO_PLAN_NAME,
  FREE_PLAN_INCLUDED,
  INCLUDED_CALCULATORS,
  PAGE_COST_DOLLARS,
  PROPERTY_PAGE_LIFE_DAYS,
  REMOVE_BRAND_DOLLARS,
} from '@/lib/lo/editorPlan';
import { SAMPLE_FLYER_PATH } from '@/lib/lo/sampleFlyer';

const NO_CARD_LINE = 'Start free. No credit card needed.';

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
    title: 'Get verified and publish',
    body: 'Dett.io checks your NMLS ID, name and state licenses against the public NMLS record before your page can publish. Pages publish only after we approve it. Until then, the page stays private.',
  },
];

const included = [
  {
    title: 'Your photo, logo and brand color',
    body: 'Borrowers see the photo, logo, and brand color you add.',
    icon: <Palette />,
  },
  {
    title: 'Call, Email and apply buttons',
    body: "Call and Email use the contact details you add. The apply button opens your company's application at a link you provide. Applying is not an approval or a commitment to lend.",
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
    title: 'QR codes for your page and flyers',
    body: 'Free on every plan. Download a QR code for your page, and every property flyer gets its own.',
    icon: <QrCode2 />,
  },
  {
    title: 'Co-branded property flyers',
    body: `Flyers with the listing agent, your calculators prefilled with the home's numbers, and a QR code. Each flyer lasts ${PROPERTY_PAGE_LIFE_DAYS} days.`,
    icon: <HomeWork />,
    link: { href: SAMPLE_FLYER_PATH, label: 'Try a sample flyer' },
  },
  {
    title: 'Embeddable "Powered by Dett.io"',
    body: 'A small Powered by Dett.io link stays on the page and on results a borrower saves or shares. Free pages always show it.',
    icon: <VerifiedUser />,
  },
];

function PageActions({ align }: { align: 'flex-start' | 'center' }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      useFlexGap
      sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: align, flexWrap: { sm: 'wrap' }, '& .MuiButton-root': { whiteSpace: 'nowrap' } }}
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
      <Button component={Link} href={SAMPLE_FLYER_PATH} variant="text" size="large">
        Try a sample flyer
      </Button>
      <Typography variant="body2" color="text.secondary" sx={{ alignSelf: 'center', textAlign: 'center' }}>
        Already have a page?{' '}
        <Link href="/lo/start" style={{ color: 'inherit', fontWeight: 700 }}>
          Log in
        </Link>
      </Typography>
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
            borderBottomLeftRadius: '12px',
            borderBottomRightRadius: '12px',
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
                      borderRadius: '4px',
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
                  <Typography variant="body1" sx={{ fontWeight: 700 }}>
                    {NO_CARD_LINE}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520 }}>
                    {TECHNOLOGY_LINE}
                  </Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
                <Card sx={{ borderRadius: '10px', boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }} aria-hidden>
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
                            borderRadius: '4px',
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
                    <Box sx={{ mt: 2.5, p: 2, borderRadius: '4px', bgcolor: 'grey.50' }}>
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
                Calculators on the page stay free for borrowers.
              </Typography>
            </Stack>
            <Grid container spacing={3} sx={{ mb: 4 }} data-plan-lists="">
              {[
                { heading: 'On every plan', items: ON_EVERY_PLAN },
                { heading: `${SOLO_PLAN_NAME} adds`, items: SOLO_ORIGINATOR_ADDS },
              ].map((list) => (
                <Grid key={list.heading} size={{ xs: 12, md: 6 }}>
                  <Card sx={{ height: '100%', p: 1 }}>
                    <CardContent>
                      <Typography variant="h4" component="h3" gutterBottom>
                        {list.heading}
                      </Typography>
                      <Box component="ul" sx={{ pl: 2.5, mt: 1, mb: 0, color: 'text.secondary' }}>
                        {list.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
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
                      {'link' in item && item.link ? (
                        <Button component={Link} href={item.link.href} endIcon={<ArrowForward />} sx={{ mt: 1, px: 0 }}>
                          {item.link.label}
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        <Box component="section" id="pricing" aria-labelledby="pricing-heading" sx={{ py: { xs: 8, md: 12 } }}>
          <Container maxWidth="lg">
            <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 6 }, maxWidth: 640 }}>
              <Typography id="pricing-heading" variant="h2" component="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
                Pricing
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Start free. Upgrade when you want more. Add-ons are optional.
              </Typography>
            </Stack>

            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: '100%', p: 1 }}>
                  <CardContent>
                    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <Typography variant="h4" component="h3">
                        Free
                      </Typography>
                      <Typography component="p" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 700, lineHeight: 1.15, m: 0 }}>
                        $0
                      </Typography>
                    </Stack>
                    <Typography variant="body1" sx={{ fontWeight: 700, mt: 1 }}>
                      No credit card needed.
                    </Typography>
                    <Box component="ul" sx={{ pl: 2.5, mt: 1.5, mb: 0, color: 'text.secondary' }}>
                      {FREE_PLAN_INCLUDED.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: '100%', p: 1 }}>
                  <CardContent>
                    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <Typography variant="h4" component="h3">
                        {SOLO_PLAN_NAME}
                      </Typography>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography component="p" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 700, lineHeight: 1.15, m: 0 }}>
                          ${BASE_MONTH_DOLLARS}/month
                        </Typography>
                        <Stack direction="row" spacing={1} sx={{ mt: 0.5, justifyContent: 'flex-end', alignItems: 'center' }}>
                          <Typography variant="body1" color="text.secondary">
                            or ${BASE_YEAR_DOLLARS}/year
                          </Typography>
                          <Chip
                            label={`Save ${YEARLY_DISCOUNT_PERCENT}%`}
                            size="small"
                            color="success"
                            sx={{ fontWeight: 700 }}
                          />
                        </Stack>
                      </Box>
                    </Stack>
                    <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5 }} data-auto-renewal="">
                      {autoRenewalTerms('monthly', BASE_MONTH_DOLLARS)} Yearly: {autoRenewalTerms('annual', BASE_YEAR_DOLLARS)} At checkout you
                      confirm: {AUTO_RENEWAL_AGREE_LABEL}
                    </Typography>
                    <Box component="ul" sx={{ pl: 2.5, mt: 1.5, mb: 0, color: 'text.secondary' }}>
                      <li>{INCLUDED_CALCULATORS} calculators of your choice</li>
                      <li>Save and share for borrowers</li>
                      <li>Opt-in lead delivery by email</li>
                      <li>Full analytics: trends, calculator use, leads, QR and flyer scans</li>
                      <li>QR codes for your page and each flyer</li>
                      <li>{FLYER_PRICE_SENTENCE}</li>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Typography variant="h4" component="h3" sx={{ mb: 2 }}>
              Add-ons
            </Typography>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Card sx={{ height: '100%', p: 1 }}>
                  <CardContent>
                    <Typography variant="h4" component="h3" gutterBottom>
                      Extra calculators
                    </Typography>
                    <Typography component="p" sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 700, lineHeight: 1.3, m: 0 }}>
                      ${EXTRA_EACH_DOLLARS}/month each
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mt: 0.75 }}>
                      or ${EXTRA_ALL_DOLLARS}/month for all {EXTRA_CALCULATOR_CAP}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Card sx={{ height: '100%', p: 1 }}>
                  <CardContent>
                    <Typography variant="h4" component="h3" gutterBottom>
                      {BRANDING_ADDON_NAME}
                    </Typography>
                    <Typography component="p" sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 700, lineHeight: 1.3, m: 0 }}>
                      ${REMOVE_BRAND_DOLLARS}/month
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mt: 0.75 }}>
                      On the {SOLO_PLAN_NAME} plan. {BRANDING_ADDON_SUBLINE}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Card sx={{ height: '100%', p: 1 }}>
                  <CardContent>
                    <Typography variant="h4" component="h3" gutterBottom>
                      Property flyers
                    </Typography>
                    <Typography component="p" sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 700, lineHeight: 1.3, m: 0 }}>
                      ${PAGE_COST_DOLLARS} per flyer
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mt: 0.75 }}>
                      {FLYER_PRICE_SENTENCE} {CREDIT_POLICY_SENTENCE} Each flyer lasts {PROPERTY_PAGE_LIFE_DAYS} days.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Box sx={{ mt: { xs: 4, md: 6 } }}>
              <PageActions align="center" />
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
                Pages publish only after Dett.io verifies the loan officer&apos;s NMLS ID and state licenses.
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
                Claim your link, add your profile, and publish after we verify your NMLS record.
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>
                {NO_CARD_LINE}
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
