'use client';

import Link from 'next/link';
import {
  Box,
  Container,
  Typography,
  Paper,
  Stack,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { Calculate, Place } from '@mui/icons-material';
import { Header } from '@/components/mui/Header';
import { Footer } from '@/components/mui/Footer';
import { JsonLd } from '@/components/JsonLd';
import { LOCATION_REGIONS, type LocationRegion } from '@/lib/locations/locationData';
import { formatCurrency } from '@/lib/format';

export interface StateMortgageIndexRow {
  slug: string;
  label: string;
  region: LocationRegion;
  median: number;
  taxRate: number;
  payment: number;
}

const usd = formatCurrency;

export function StateMortgageIndexContent({
  rows,
  interestRate,
}: {
  rows: StateMortgageIndexRow[];
  interestRate: number;
}) {

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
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
          ],
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'State mortgage calculators',
          itemListElement: rows.map((r, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: `${r.label} Mortgage Calculator`,
            url: `https://dett.io/mortgage-calculator/${r.slug}`,
          })),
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
            <Chip
              icon={<Place sx={{ fontSize: 16 }} />}
              label="50 states + D.C."
              size="small"
              sx={{ mb: 2, bgcolor: 'primary.50', color: 'primary.main', fontWeight: 600 }}
            />
            <Typography variant="h1" component="h1" sx={{ fontSize: { xs: 32, sm: 40, md: 48 }, mb: 2 }}>
              Mortgage Calculator by State
            </Typography>
            <Typography
              variant="h6"
              component="p"
              sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 740, lineHeight: 1.6, mb: 3 }}
            >
              Where you buy changes your payment as much as what you buy. Property taxes and homeowners
              insurance can add hundreds of dollars a month. Pick your state to see local numbers, or
              open the mortgage calculator and enter your ZIP code.
            </Typography>
            <Button
              component={Link}
              href="/calculators/mortgage-cost"
              variant="contained"
              size="large"
              startIcon={<Calculate />}
              sx={{ fontWeight: 700 }}
            >
              Open the mortgage calculator
            </Button>
          </Container>
        </Box>

        <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
          <Stack spacing={6}>
            <Box>
              <Typography variant="h4" component="h2" sx={{ mb: 2.5, fontSize: { xs: 24, md: 28 } }}>
                Choose Your State
              </Typography>
              {LOCATION_REGIONS.map((region) => (
                <Box key={region.id} sx={{ mb: 3 }}>
                  <Typography variant="h6" component="h3" sx={{ mb: 1.5, fontWeight: 700 }}>
                    {region.label}
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" gap={1.25}>
                    {rows
                      .filter((r) => r.region === region.id)
                      .sort((a, b) => a.label.localeCompare(b.label))
                      .map((loc) => (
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
                </Box>
              ))}
            </Box>

            <Box>
              <Typography variant="h4" component="h2" sx={{ mb: 1, fontSize: { xs: 24, md: 28 } }}>
                Average Mortgage Payment by State
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Median-priced home, 20% down, 30-year fixed at {interestRate}%, with each
                state&apos;s effective property tax rate and typical homeowners insurance.
              </Typography>
              <Paper
                elevation={0}
                sx={{ borderRadius: '10px', border: '1px solid', borderColor: 'divider', overflowX: 'auto' }}
              >
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'grey.50' }}>
                      <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>State</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Median price</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Property tax</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Monthly payment</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((r, i) => (
                      <TableRow key={r.slug}>
                        <TableCell sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                        <TableCell>
                          <Link href={`/mortgage-calculator/${r.slug}`} style={{ color: 'inherit' }}>
                            {r.label}
                          </Link>
                        </TableCell>
                        <TableCell align="right">{usd(r.median)}</TableCell>
                        <TableCell align="right">{r.taxRate}%</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {usd(r.payment)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            </Box>

            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6, display: 'block' }}>
              Educational estimates. Median prices (Redfin via Bankrate), effective property tax rates
              (Tax Foundation), and insurance (Bankrate 2026 averages) vary by county, property, and
              borrower. See our{' '}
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
