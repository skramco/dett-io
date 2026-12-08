'use client';

import Link from 'next/link';
import {
  Box,
  Container,
  Typography,
  Stack,
} from '@mui/material';
import { Header } from '@/components/mui/Header';
import { Footer } from '@/components/mui/Footer';
import { ClozableLink } from '@/components/mui/ClozableBlurb';

export default function AboutPage() {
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
              About Dett.io
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 2, maxWidth: 640 }}>
              Independent mortgage calculators with documented math — built because running the
              numbers on your biggest purchase shouldn&apos;t require handing over your email.
            </Typography>
          </Container>
        </Box>

        <Container
          maxWidth="md"
          sx={{
            py: { xs: 6, md: 8 },
            '& h2': { fontSize: { xs: 22, md: 26 }, fontWeight: 700, mt: 5, mb: 1.5 },
            '& p': { fontSize: '1rem', lineHeight: 1.8, color: 'text.secondary', mb: 2 },
            '& ul': { pl: 3, mb: 2, '& li': { fontSize: '1rem', lineHeight: 1.8, color: 'text.secondary', mb: 0.5 } },
          }}
        >
          <Stack spacing={0}>
            <h2>Who&apos;s behind this</h2>
            <p>
              Dett.io is built by <strong>Knowe LLC</strong>, a team of 30+ year mortgage industry
              veterans and mortgage technologists by trade. We&apos;ve worked with and built
              technology for some of the largest lenders, banks, and credit unions in the country.
              We built these calculators to give borrowers the same clear math we use every day
              — free, with no signup.
            </p>
            <p>
              Knowe LLC is a Delaware limited liability company.{' '}
              <a href="https://knowe.one" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                Dett.io is a Knowe LLC company
              </a>
              . <ClozableLink placement="about">Clozable</ClozableLink> is a sibling Knowe
              platform for getting mortgage-ready — a quiet next step if you&apos;re thinking
              about buying or refinancing. It is not required to use these calculators.
            </p>

            <h2>Our independence</h2>
            <p>
              Dett.io is <strong>not</strong> a mortgage lender, broker, or advisor, and we are not
              owned by or affiliated with one. Specifically:
            </p>
            <ul>
              <li>We do not sell, rent, or share leads. There are no email gates or phone-number forms in front of any result.</li>
              <li>We do not accept payment from lenders to influence calculator results, defaults, or recommendations.</li>
              <li>Calculator math runs in your browser. We keep anonymous usage data, such as which calculator was used and the numbers entered, rounded into ranges, so we can improve our tools. We don&apos;t ask for your name or email, and we don&apos;t store your IP address with this data. If you email yourself a copy of your results, we use that address only to send the email.</li>
              <li>Where we link to external products or partners, including links marked &apos;paid link&apos;, those links are clearly labeled and never change the math. Some paid links may earn Knowe LLC a commission. No lender pays us for them. See our <Link href="/affiliate-disclosure" style={{ color: 'inherit' }}>Affiliate Disclosure</Link>.</li>
            </ul>

            <h2>How the math works</h2>
            <p>
              Every calculator documents its formulas, rate tables, and data sources — including
              Freddie Mac&apos;s Primary Mortgage Market Survey, FHFA loan limits, HUD&apos;s FHA
              mortgage insurance schedule, and the VA funding fee tables. Each calculator page
              shows when it was last reviewed. The full details are on our{' '}
              <Link href="/methodology" style={{ color: 'inherit' }}>Methodology page</Link>.
            </p>

            <h2>What we are not</h2>
            <p>
              We are mortgage technologists, not licensed financial professionals. Our calculators are
              educational tools that produce estimates — they are not loan offers,
              pre-qualifications, or financial advice. Before making decisions, compare official
              Loan Estimates from multiple lenders and consult qualified professionals. See our{' '}
              <Link href="/terms" style={{ color: 'inherit' }}>Terms of Use</Link> for full
              details.
            </p>

            <h2>Contact</h2>
            <p>
              Questions, corrections, or feedback? Email{' '}
              <a href="mailto:legal@dett.io" style={{ color: 'inherit' }}>legal@dett.io</a>. If you
              spot an error in our math, we want to know — accuracy is the whole point.
            </p>
          </Stack>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
}
