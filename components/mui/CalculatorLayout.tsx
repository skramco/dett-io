'use client';

import Link from "next/link";
import { ReactNode, useEffect, useRef } from "react";
import { pickSerializableInputs } from '@/lib/share/calculatorState';
import { useReportLoInputs } from '@/lib/lo/pageContext';
import { trackEvent } from '@/lib/analytics';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  Chip,
  Stack,
} from '@mui/material';
import { ArrowBack, Calculate, EventAvailable, OpenInNew } from '@mui/icons-material';
import { formatLastUpdated } from '@/lib/calculators/calculatorMeta';
import { getCalculatorLastUpdated } from '@/lib/seo/contentDates';
import { Header } from './Header';
import { Footer } from './Footer';
import { RelatedCalculators } from './calculator/RelatedCalculators';
import { RelatedGuides } from './calculator/RelatedGuides';
import { ClozableCTA } from './calculator/ClozableCTA';
import { ActionBar } from './calculator/ActionBar';
import { ShowMeTheMath } from './calculator/ShowMeTheMath';
import { CalculatorSeoFooter } from './calculator/CalculatorSeoFooter';
import { EmbedThisCalculator } from './calculator/EmbedThisCalculator';
import { useEmbedContext, useIsEmbed } from '@/lib/embedContext';
import { useCalculatorUsageLog } from '@/lib/hooks/useCalculatorUsageLog';
import { LoCalculatorFrame } from '@/components/lo/LoCalculatorFrame';
import { calculatorLayoutMode } from '@/lib/lo/layoutMode';
import { useIsLoPage } from '@/lib/lo/pageContext';
import { ScenarioBar } from './scenario/ScenarioBar';
import { calculatorBodySx } from './calculator/calculatorBodySx';

interface RelatedCalculator {
  slug: string;
  name: string;
}

interface ActionBarData {
  summary: string;
  details: Record<string, number | string>;
  insights: string[];
  inputs: Record<string, unknown>;
}

interface CalculatorLayoutProps {
  children: ReactNode;
  title: string;
  description: string;
  relatedCalculators?: RelatedCalculator[];
  actionBarData?: ActionBarData;
  calculatorSlug?: string;
  /** Key assumptions shown above the fold (e.g. rate, term). A standing rate/APR note is always appended. */
  assumptions?: string[];
}

// Reg Z hygiene: shown with every assumptions block so rate figures are never
// mistaken for an advertised APR or an offer of credit.
const RATE_APR_NOTE =
  'Rates shown are interest rates used for estimation only — not APRs and not offers. APR reflects fees and other loan costs and may differ from the interest rate shown.';

// Dotted background pattern
const dottedBackground = {
  backgroundImage: `radial-gradient(circle, #D1D5DB 1px, transparent 1px)`,
  backgroundSize: '24px 24px',
};

export default function CalculatorLayout({ children, title, description, relatedCalculators, actionBarData, calculatorSlug, assumptions }: CalculatorLayoutProps) {
  const hasTracked = useRef(false);
  const isEmbed = useIsEmbed();
  const isLoPage = useIsLoPage();
  const reportLoInputs = useReportLoInputs();
  const layoutMode = calculatorLayoutMode(isEmbed, isLoPage);
  const lastUpdated = calculatorSlug ? getCalculatorLastUpdated(calculatorSlug) : null;
  const { appearance, slug: embedSlug } = useEmbedContext();
  const poweredByHref = `https://dett.io/calculators/${calculatorSlug || embedSlug || ''}`;

  useEffect(() => {
    if (actionBarData?.summary && calculatorSlug && !hasTracked.current) {
      hasTracked.current = true;
      trackEvent(isEmbed ? 'embed_calculator_used' : 'calculator_used', {
        calculator_slug: calculatorSlug,
        ...(isEmbed && { referrer: typeof window !== 'undefined' ? document.referrer : '' }),
      });
    }
  }, [actionBarData?.summary, calculatorSlug, isEmbed]);

  useEffect(() => {
    if (!isLoPage || !reportLoInputs || !calculatorSlug) return;
    const serial = pickSerializableInputs(actionBarData?.inputs);
    if (!serial) return;
    reportLoInputs(calculatorSlug, serial);
  }, [isLoPage, reportLoInputs, calculatorSlug, actionBarData]);

  useCalculatorUsageLog(
    calculatorSlug,
    actionBarData?.inputs,
    Boolean(calculatorSlug && actionBarData?.summary)
  );

  // ── Embed mode: stripped-down layout with branding bar ──
  if (layoutMode === 'embed') {
    const attribution = (
      <Box
        component="a"
        href={poweredByHref}
        target="_blank"
        rel="noopener"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          px: 1.25,
          py: 0.5,
          borderRadius: '4px',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          textDecoration: 'none',
          fontWeight: 700,
          fontSize: '0.7rem',
          flexShrink: 0,
          '&:hover': { bgcolor: 'primary.dark' },
        }}
      >
        Powered by Dett.io
        <OpenInNew sx={{ fontSize: 12 }} />
      </Box>
    );

    return (
      <Box
        data-embed-root=""
        sx={{
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.default',
          height: 'auto',
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            px: { xs: 2, md: 3 },
            py: appearance.showTitle ? { xs: 2, md: 2.5 } : 1.25,
            bgcolor: 'background.paper',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
            {appearance.showTitle ? (
              <Stack direction="row" alignItems="flex-start" spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
                <Calculate sx={{ fontSize: 28, color: 'primary.main', mt: 0.3, flexShrink: 0 }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1rem', md: '1.15rem' }, lineHeight: 1.3 }}>
                    {title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontSize: '0.8rem', lineHeight: 1.4, display: { xs: 'none', sm: '-webkit-box' }, WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {description}
                  </Typography>
                </Box>
              </Stack>
            ) : (
              <Box sx={{ flex: 1 }} />
            )}
            {attribution}
          </Stack>
        </Box>

        {/* Assumptions (above the fold) */}
        {assumptions && assumptions.length > 0 && (
          <Box sx={{ px: { xs: 2, md: 3 }, py: 1.25, bgcolor: 'grey.100', borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5, display: 'block' }}>
              <strong>Assumptions:</strong> {assumptions.join(' · ')} · {RATE_APR_NOTE}
            </Typography>
          </Box>
        )}

        {/* Calculator content. Do not grow: the iframe hugs this shell, so extra
            flex space would be reported as content height. */}
        <Box component="main">
          <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
            <Box
              sx={{
                ...calculatorBodySx(16),
                '& .MuiPaper-root': {
                  borderRadius: '10px',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  border: '1px solid',
                  borderColor: 'divider',
                },
                '& input, & select': { borderRadius: '6px'},
                '& .calculator-inputs': {
                  maxHeight: 'none',
                  overflow: 'visible',
                  position: 'relative',
                  top: 'auto',
                  pb: 0,
                },
                ...(!appearance.showCharts && {
                  '& .recharts-responsive-container, & .recharts-wrapper, & [data-dett-chart]': {
                    display: 'none !important',
                  },
                }),
              }}
            >
              <Box data-pdf-capture>{children}</Box>
            </Box>
          </Container>

          {calculatorSlug && actionBarData && actionBarData.details && (
            <Container maxWidth="lg" sx={{ pb: 2 }}>
              <ShowMeTheMath calculatorSlug={calculatorSlug} details={actionBarData.details} />
            </Container>
          )}
        </Box>

        <Box
          sx={{
            px: { xs: 2, md: 3 },
            py: 1.5,
            bgcolor: 'grey.900',
            borderTop: '1px solid',
            borderColor: 'grey.800',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1}>
            <Typography variant="caption" sx={{ color: 'grey.500' }}>
              Free calculator — estimates only, not financial advice. Dett.io is owned by Knowe LLC.
            </Typography>
            <Box
              component="a"
              href={poweredByHref}
              target="_blank"
              rel="noopener"
              sx={{
                color: 'grey.300',
                textDecoration: 'underline',
                textUnderlineOffset: '2px',
                fontWeight: 700,
                fontSize: '0.75rem',
                '&:hover': { color: 'white' },
              }}
            >
              Powered by Dett.io
            </Box>
          </Stack>
        </Box>
      </Box>
    );
  }

  // Loan officer page: calculator body only. Not embed mode, so no Powered-by chip.
  if (layoutMode === 'lo') {
    const assumptionsBlock =
      assumptions && assumptions.length > 0 ? (
        <Box sx={{ px: { xs: 2, md: 3 }, py: 1.25, bgcolor: 'grey.100', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5, display: 'block' }}>
            <strong>Assumptions:</strong> {assumptions.join(' · ')} · {RATE_APR_NOTE}
          </Typography>
        </Box>
      ) : null;

    const math =
      calculatorSlug && actionBarData && actionBarData.details ? (
        <Box sx={{ pb: 2 }}>
          <ShowMeTheMath calculatorSlug={calculatorSlug} details={actionBarData.details} />
        </Box>
      ) : null;

    const disclaimer = (
      <Box sx={{ pb: { xs: 4, md: 6 } }}>
        <Box sx={{ px: 2, py: 2, bgcolor: 'grey.50', borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.8125rem', lineHeight: 1.7 }}>
            <strong>Important:</strong> This calculator provides estimates for educational purposes only. Results are not a loan offer, pre-qualification, pre-approval, or commitment to lend. Actual rates, terms, payments, and eligibility are determined by mortgage lenders based on your complete financial profile, credit history, property appraisal, and current market conditions. Dett.io is not a lender, broker, or financial advisor. Consult qualified professionals before making financial decisions. See our <a href="/terms" style={{ color: 'inherit' }}>Terms of Use</a> for full details.
          </Typography>
        </Box>
      </Box>
    );

    return (
      <LoCalculatorFrame
        calculatorSlug={calculatorSlug}
        assumptions={assumptionsBlock}
        math={math}
        disclaimer={disclaimer}
        relocateKeyInsights
      >
        {children}
      </LoCalculatorFrame>
    );
  }

  // ── Standard (non-embed) layout ──
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* JSON-LD (WebApplication + FAQPage + BreadcrumbList) is emitted by the
          server route layout via CalculatorStructuredData — not duplicated here. */}
      <Header />

      <Box component="main" sx={{ flex: 1 }}>
        {/* Hero Section with gradient and decorative elements */}
        <Box 
          sx={{ 
            position: 'relative',
            pt: { xs: 4, md: 6 },
            pb: { xs: 6, md: 8 },
            bgcolor: 'grey.100',
            borderBottomLeftRadius: '12px',
            borderBottomRightRadius: '12px',
            ...dottedBackground,
            overflow: 'hidden',
          }}
        >
          {/* Decorative gradient orbs */}
          <Box
            sx={{
              position: 'absolute',
              top: -100,
              right: -100,
              width: 300,
              height: 300,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(25, 107, 192, 0.1) 0%, rgba(16, 185, 129, 0.1) 100%)',
              filter: 'blur(60px)',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              bottom: -50,
              left: -50,
              width: 250,
              height: 250,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(25, 107, 192, 0.08) 100%)',
              filter: 'blur(50px)',
              pointerEvents: 'none',
            }}
          />

          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
            {/* Back link */}
            <Box sx={{ mb: 3 }}>
              <Link href="/calculators" style={{ textDecoration: 'none' }}>
                <Button
                  startIcon={<ArrowBack />}
                  size="small"
                  sx={{
                    color: 'text.secondary',
                    bgcolor: 'background.paper',
                    px: 2,
                    '&:hover': {
                      color: '#196bc0',
                      bgcolor: 'background.paper',
                      boxShadow: 1,
                    },
                  }}
                >
                  All Calculators
                </Button>
              </Link>
            </Box>

            {/* Page header with icon */}
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 3 }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  bgcolor: '#196bc0',
                  color: 'white',
                  borderRadius: '10px',
                  display: { xs: 'none', sm: 'flex' },
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Calculate sx={{ fontSize: 40 }} />
              </Paper>
              
              <Box sx={{ flex: 1 }}>
                <Chip
                  label="Free Calculator"
                  size="small"
                  sx={{ 
                    mb: 2,
                    bgcolor: 'secondary.light',
                    color: '#065F46',
                    fontWeight: 600,
                  }}
                />
                <Typography 
                  variant="h1" 
                  component="h1"
                  sx={{ 
                    fontSize: { xs: 28, sm: 36, md: 44 },
                    mb: 2,
                    fontWeight: 600,
                  }}
                >
                  {title}
                </Typography>
                <Typography 
                  variant="h6" 
                  color="text.secondary"
                  sx={{ 
                    maxWidth: 700,
                    fontWeight: 400,
                    fontSize: { xs: '1rem', md: '1.125rem' },
                  }}
                >
                  {description}
                </Typography>
                {lastUpdated && (
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                    sx={{ mt: 2 }}
                  >
                    <EventAvailable sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      Last updated {formatLastUpdated(lastUpdated)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" aria-hidden="true">
                      ·
                    </Typography>
                    <Link href="/methodology" style={{ textDecoration: 'none' }}>
                      <Typography
                        variant="body2"
                        sx={{
                          color: 'primary.main',
                          fontWeight: 600,
                          '&:hover': { textDecoration: 'underline' },
                        }}
                      >
                        How our math works
                      </Typography>
                    </Link>
                  </Stack>
                )}

                {/* Assumptions (above the fold) */}
                {assumptions && assumptions.length > 0 && (
                  <Paper
                    elevation={0}
                    sx={{
                      mt: 2.5,
                      px: 2,
                      py: 1.5,
                      maxWidth: 700,
                      borderRadius: '10px',
                      bgcolor: 'rgba(255, 255, 255, 0.8)',
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'text.secondary' }}>
                      Assumptions
                    </Typography>
                    <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
                      {assumptions.map((item, index) => (
                        <Typography key={index} component="li" variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.6, display: 'list-item' }}>
                          {item}
                        </Typography>
                      ))}
                      <Typography component="li" variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.6, display: 'list-item' }}>
                        {RATE_APR_NOTE}
                      </Typography>
                    </Box>
                  </Paper>
                )}
              </Box>
            </Box>
          </Container>
        </Box>

        {/* Calculator columns: inputs flow with the page; results stick on desktop */}
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
          <Box sx={calculatorBodySx(88)}>
            <ScenarioBar calculatorInputs={actionBarData?.inputs} />
            <Box data-pdf-capture>
              {children}
            </Box>
          </Box>
        </Container>

        {/* Show Me the Math */}
        {calculatorSlug && actionBarData && actionBarData.details && (
          <Container maxWidth="lg" sx={{ pb: 2 }}>
            <ShowMeTheMath calculatorSlug={calculatorSlug} details={actionBarData.details} />
          </Container>
        )}

        {/* Action Bar */}
        {actionBarData && actionBarData.summary && (
          <Container maxWidth="lg" sx={{ pb: 2 }}>
            <ActionBar
              calculatorName={title}
              summary={actionBarData.summary}
              details={actionBarData.details}
              insights={actionBarData.insights}
              inputs={actionBarData.inputs}
            />
          </Container>
        )}

        {/* Clozable — sits with results so it reads as a next step, not a footer promo */}
        <Container maxWidth="lg" sx={{ pb: { xs: 2, md: 3 } }}>
          <ClozableCTA calculatorSlug={calculatorSlug} />
        </Container>

        {/* Related Calculators, Related Guides */}
        <Container maxWidth="lg" sx={{ pb: { xs: 4, md: 6 } }}>
          {relatedCalculators && relatedCalculators.length > 0 && (
            <RelatedCalculators calculators={relatedCalculators} />
          )}
          {calculatorSlug && (
            <RelatedGuides calculatorSlug={calculatorSlug} />
          )}
          <EmbedThisCalculator slug={calculatorSlug} name={title} />
        </Container>

        {/* FAQ + Methodology / sources / last updated (matches FAQPage JSON-LD) */}
        {calculatorSlug && (
          <Container maxWidth="lg" sx={{ pb: { xs: 4, md: 6 } }}>
            <CalculatorSeoFooter calculatorSlug={calculatorSlug} />
          </Container>
        )}

        {/* Calculator Disclaimer */}
        <Container maxWidth="lg" sx={{ pb: { xs: 4, md: 6 } }}>
          <Box sx={{ px: 2, py: 2, bgcolor: 'grey.50', borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.8125rem', lineHeight: 1.7 }}>
              <strong>Important:</strong> This calculator provides estimates for educational purposes only. Results are not a loan offer, pre-qualification, pre-approval, or commitment to lend. Actual rates, terms, payments, and eligibility are determined by mortgage lenders based on your complete financial profile, credit history, property appraisal, and current market conditions. Dett.io is not a lender, broker, or financial advisor. Consult qualified professionals before making financial decisions. See our <a href="/terms" style={{ color: 'inherit' }}>Terms of Use</a> for full details.
            </Typography>
          </Box>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
}
