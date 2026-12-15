'use client';

import Link from 'next/link';
import {
  Box,
  Container,
  Typography,
  Stack,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
} from '@mui/material';
import { ExpandMore, Calculate, ArrowBack, Place, ArrowForward } from '@mui/icons-material';
import { Header } from '@/components/mui/Header';
import { Footer } from '@/components/mui/Footer';
import { FAQJsonLd, JsonLd } from '@/components/JsonLd';
import { formatCurrency } from '@/lib/format';
import type { StateMortgagePageData } from '@/lib/locations/stateMortgageMath';

const usd = formatCurrency;

const h2Sx = { mb: 2, fontSize: { xs: 24, md: 28 } } as const;

function StatCard({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 3 },
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
        flex: '1 1 200px',
        minWidth: 180,
      }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        {label}
      </Typography>
      <Typography variant="h5" component="p" sx={{ fontWeight: 700 }} data-speakable>
        {value}
      </Typography>
      {caption && (
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      )}
    </Paper>
  );
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <Paper
      elevation={0}
      sx={{ borderRadius: '10px', border: '1px solid', borderColor: 'divider', overflowX: 'auto' }}
    >
      <Table size="small">{children}</Table>
    </Paper>
  );
}

const headCell = { fontWeight: 700, whiteSpace: 'nowrap' } as const;

export function StateMortgagePageContent({
  data,
  otherLocations,
}: {
  data: StateMortgagePageData;
  otherLocations: { slug: string; label: string }[];
}) {
  const { location, label, assumptions, interestRate, example } = data;
  const url = `https://dett.io/mortgage-calculator/${location.slug}`;
  const taxAndInsShare = Math.round(((example.propertyTax + example.insurance) / example.total) * 100);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <FAQJsonLd questions={data.faqs} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://dett.io' },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Mortgage Calculator by State',
              item: 'https://dett.io/mortgage-calculator',
            },
            { '@type': 'ListItem', position: 3, name: `${label} Mortgage Calculator`, item: url },
          ],
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: `${label} Mortgage Calculator`,
          url,
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description: `Estimate your monthly mortgage payment in ${label} with local property tax and homeowners insurance included.`,
          dateModified: location.lastUpdated,
          publisher: { '@type': 'Organization', name: 'Dett.io', url: 'https://dett.io' },
        }}
      />

      <Box component="main" sx={{ flex: 1 }}>
        <Box
          sx={{
            pt: { xs: 6, md: 8 },
            pb: { xs: 6, md: 8 },
            bgcolor: 'grey.50',
            borderBottomLeftRadius: '12px',
            borderBottomRightRadius: '12px',
          }}
        >
          <Container maxWidth="md">
            <Link
              href="/mortgage-calculator"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 16 }}
            >
              <ArrowBack sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary" sx={{ '&:hover': { color: 'primary.main' } }}>
                All states
              </Typography>
            </Link>

            <Chip
              icon={<Place sx={{ fontSize: 16 }} />}
              label={`${location.stateAbbr} · ${data.year}`}
              size="small"
              sx={{ mb: 2, ml: 1, bgcolor: 'primary.50', color: 'primary.main', fontWeight: 600 }}
            />

            <Typography variant="h1" component="h1" sx={{ fontSize: { xs: 32, sm: 40, md: 48 }, mb: 2 }}>
              {label} Mortgage Calculator
            </Typography>

            <Typography
              variant="h6"
              component="p"
              data-speakable
              sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 740, lineHeight: 1.6, mb: 3 }}
            >
              The typical {label} home sells for about {usd(example.homePrice)}. With{' '}
              {assumptions.downPaymentPercent}% down and a {assumptions.loanTermYears}-year fixed rate of{' '}
              {interestRate}%, the full monthly payment is about <strong>{usd(example.total)}</strong>,
              including {label}&apos;s {location.propertyTaxRate}% property tax and homeowners insurance.
            </Typography>

            <Button
              component={Link}
              href={data.calculatorHref}
              variant="contained"
              size="large"
              startIcon={<Calculate />}
              sx={{ fontWeight: 700 }}
            >
              Calculate my {label} payment
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              Opens the full mortgage calculator with {label} taxes and insurance filled in. Change
              the price, down payment, rate, HOA, or ZIP code.
            </Typography>
          </Container>
        </Box>

        <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
          <Stack spacing={6}>
            <Box>
              <Typography variant="h4" component="h2" sx={{ ...h2Sx, mb: 2.5 }}>
                {label} Monthly Mortgage Payment Breakdown
              </Typography>
              <Stack direction="row" flexWrap="wrap" gap={2}>
                <StatCard
                  label="Total monthly payment"
                  value={usd(example.total)}
                  caption={`#${data.paymentRank} highest of ${data.jurisdictionCount}`}
                />
                <StatCard
                  label="Principal & interest"
                  value={usd(example.principalAndInterest)}
                  caption={`${usd(example.loanAmount)} loan at ${interestRate}%`}
                />
                <StatCard
                  label="Property tax"
                  value={`${usd(example.propertyTax)}/mo`}
                  caption={`${location.propertyTaxRate}% rate · #${data.propertyTaxRank} highest`}
                />
                <StatCard
                  label="Homeowners insurance"
                  value={`${usd(example.insurance)}/mo`}
                  caption="Typical premium on the median home"
                />
                <StatCard
                  label="Income needed"
                  value={usd(data.incomeNeeded)}
                  caption="Per year, at 28% of gross income"
                />
                <StatCard
                  label="2026 conforming loan limit"
                  value={usd(location.conformingLoanLimit)}
                  caption={
                    location.highCostLoanLimit
                      ? `High-cost counties up to ${usd(location.highCostLoanLimit)}`
                      : 'One-unit baseline'
                  }
                />
              </Stack>
              <Typography variant="body1" color="text.secondary" sx={{ mt: 2.5, lineHeight: 1.8 }}>
                Taxes and insurance make up {taxAndInsShare}% of the payment on a typical {label} home.
                Many online mortgage calculators show only principal and interest, which understates what
                you actually pay each month.
              </Typography>
            </Box>

            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, md: 4 },
                bgcolor: 'primary.50',
                borderRadius: '10px',
                border: '1px solid',
                borderColor: 'primary.100',
              }}
            >
              <Typography variant="h5" component="h2" sx={{ mb: 1.5, fontWeight: 700 }}>
                Buying a Home in {label}
              </Typography>
              <Typography variant="body1" sx={{ lineHeight: 1.8, fontSize: '1.05rem' }}>
                {location.insight}
              </Typography>
            </Paper>

            <Box>
              <Typography variant="h4" component="h2" sx={{ ...h2Sx, mb: 1 }}>
                Mortgage Payments by Home Price in {label}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                {assumptions.downPaymentPercent}% down, {assumptions.loanTermYears}-year fixed at{' '}
                {interestRate}%, {location.propertyTaxRate}% property tax, insurance scaled to the price.
              </Typography>
              <TableShell>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.50' }}>
                    <TableCell sx={headCell}>Home price</TableCell>
                    <TableCell align="right" sx={headCell}>Loan</TableCell>
                    <TableCell align="right" sx={headCell}>Principal &amp; interest</TableCell>
                    <TableCell align="right" sx={headCell}>Tax + insurance</TableCell>
                    <TableCell align="right" sx={headCell}>Monthly total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.priceScenarios.map((row) => {
                    const isMedian = row.homePrice === example.homePrice;
                    return (
                      <TableRow key={row.homePrice} sx={isMedian ? { bgcolor: 'primary.50' } : undefined}>
                        <TableCell sx={{ fontWeight: isMedian ? 700 : 400 }}>
                          {usd(row.homePrice)}
                          {isMedian ? ' (median)' : ''}
                        </TableCell>
                        <TableCell align="right">{usd(row.loanAmount)}</TableCell>
                        <TableCell align="right">{usd(row.principalAndInterest)}</TableCell>
                        <TableCell align="right">{usd(row.propertyTax + row.insurance)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {usd(row.total)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </TableShell>
            </Box>

            <Box>
              <Typography variant="h4" component="h2" sx={{ ...h2Sx, mb: 1 }}>
                How Your Down Payment Changes the Payment
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Median-priced {usd(example.homePrice)} {label} home at {interestRate}%. PMI is estimated for
                a {assumptions.creditScore} credit score on a conventional loan.
              </Typography>
              <TableShell>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.50' }}>
                    <TableCell sx={headCell}>Down payment</TableCell>
                    <TableCell align="right" sx={headCell}>Cash down</TableCell>
                    <TableCell align="right" sx={headCell}>PMI</TableCell>
                    <TableCell align="right" sx={headCell}>Monthly total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.downPaymentScenarios.map((row) => (
                    <TableRow key={row.downPaymentPercent}>
                      <TableCell>{row.downPaymentPercent}%</TableCell>
                      <TableCell align="right">{usd(row.downPayment)}</TableCell>
                      <TableCell align="right">{row.pmi > 0 ? `${usd(row.pmi)}/mo` : 'None'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {usd(row.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableShell>
            </Box>

            <Box>
              <Typography variant="h4" component="h2" sx={h2Sx}>
                What a 1% Rate Change Means in {label}
              </Typography>
              <Stack direction="row" flexWrap="wrap" gap={2}>
                {data.rateScenarios.map((r) => (
                  <StatCard
                    key={r.rate}
                    label={`At ${r.rate}%${r.rate === interestRate ? ' (today)' : ''}`}
                    value={`${usd(r.total)}/mo`}
                    caption={`${usd(r.principalAndInterest)} principal & interest`}
                  />
                ))}
              </Stack>
            </Box>

            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <Calculate sx={{ color: 'primary.main' }} />
                <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
                  More {label} Calculators
                </Typography>
              </Stack>
              <Stack direction="row" flexWrap="wrap" gap={1.5}>
                {[
                  { name: `${label} Mortgage Calculator`, href: data.calculatorHref },
                  { name: `Closing Costs in ${label}`, href: `/closing-costs/${location.slug}` },
                  { name: 'How Much House Can I Afford?', href: '/calculators/affordability' },
                  { name: 'PMI Calculator', href: '/calculators/pmi' },
                  { name: 'Amortization Schedule', href: '/calculators/amortization' },
                  { name: 'Refinance Calculator', href: '/calculators/refinance' },
                ].map((calc) => (
                  <Chip
                    key={calc.href}
                    label={calc.name}
                    component={Link}
                    href={calc.href}
                    clickable
                    sx={{
                      fontWeight: 600,
                      borderRadius: '4px',
                      px: 1,
                      py: 2.5,
                      fontSize: '0.9rem',
                      bgcolor: 'white',
                      border: '1px solid',
                      borderColor: 'divider',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.50' },
                    }}
                  />
                ))}
              </Stack>
            </Box>

            <Box>
              <Typography variant="h4" component="h2" sx={h2Sx}>
                {label} Mortgage FAQs
              </Typography>
              {data.faqs.map((item) => (
                <Accordion
                  key={item.question}
                  elevation={0}
                  disableGutters
                  defaultExpanded
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: '10px !important',
                    mb: 1.5,
                    '&:before': { display: 'none' },
                    overflow: 'hidden',
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography component="h3" sx={{ fontWeight: 600 }}>
                      {item.question}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                      {item.answer}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>

            {otherLocations.length > 0 && (
              <Box>
                <Typography variant="h5" component="h2" sx={{ mb: 2, fontWeight: 700 }}>
                  Mortgage calculators for nearby states
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1.5}>
                  {otherLocations.map((loc) => (
                    <Chip
                      key={loc.slug}
                      label={`${loc.label} mortgage calculator`}
                      component={Link}
                      href={`/mortgage-calculator/${loc.slug}`}
                      clickable
                      sx={{
                        fontWeight: 600,
                        borderRadius: '4px',
                        bgcolor: 'white',
                        border: '1px solid',
                        borderColor: 'divider',
                        '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.50' },
                      }}
                    />
                  ))}
                </Stack>
                <Box sx={{ mt: 2 }}>
                  <Link href="/mortgage-calculator" style={{ textDecoration: 'none' }}>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>
                        Compare mortgage payments in all 50 states
                      </Typography>
                      <ArrowForward sx={{ fontSize: 16, color: 'primary.main' }} />
                    </Stack>
                  </Link>
                </Box>
              </Box>
            )}

            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6, display: 'block' }}>
              Figures on this page are educational estimates, last reviewed{' '}
              {new Date(location.lastUpdated).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                timeZone: 'UTC',
              })}
              . The rate is the Freddie Mac PMMS 30-year fixed average used across Dett. Median prices
              (Redfin via Bankrate), effective property tax rates (Tax Foundation), and insurance (Bankrate
              2026 averages scaled to the home price) vary by county, property, lender, and borrower. They
              are not a Loan Estimate or financial advice. See our{' '}
              <Link href="/methodology" style={{ color: 'inherit' }}>
                methodology
              </Link>
              .
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
}
