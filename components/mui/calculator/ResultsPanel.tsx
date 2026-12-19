'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Button,
  Paper,
  Typography,
  Divider,
  Chip,
  LinearProgress,
  Stack,
  Avatar,
  useTheme,
  type ButtonProps,
} from '@mui/material';
import {
  IosShare,
  TrendingUp,
  TrendingDown,
  Info,
  CheckCircle,
  Warning,
  Lightbulb,
} from '@mui/icons-material';
import { useIsLoPage, useOpenLoShare, useReportLoHeadline } from '@/lib/lo/pageContext';
import { SHARE_ILLUSTRATION_LINE } from '@/lib/lo/share';
import { isLoKeyInsightsSection, useLoKeyInsightsPlacement } from './loKeyInsightsPlacement';
import { StickyResultBar } from './StickyResultBar';

// ============================================
// HERO METRIC - The big number that matters most
// ============================================
interface HeroMetricProps {
  label: string;
  value: string;
  sublabel?: string;
  /** Smaller secondary line under the sublabel, separated by a rule (e.g. a ceiling, not a target). */
  secondary?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
}

function LoShareResultButton(props: Pick<ButtonProps, 'sx'>) {
  const openShare = useOpenLoShare();
  if (!openShare) return null;
  return (
    <Button
      variant="contained"
      color="primary"
      onClick={openShare}
      startIcon={<IosShare />}
      sx={{ mt: 1.5, height: 46, borderRadius: '6px', width: '100%', ...props.sx }}
    >
      Save / share my results
    </Button>
  );
}

export function HeroMetric({ label, value, sublabel, secondary, trend, trendLabel }: HeroMetricProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const onLoPage = useIsLoPage();
  const reportHeadline = useReportLoHeadline();
  const primary = onLoPage ? theme.palette.brand.color : theme.palette.primary.main;
  const dark = onLoPage ? theme.palette.brand.strong : theme.palette.primary.dark;
  const onColor = onLoPage ? theme.palette.brand.on : '#ffffff';

  useEffect(() => {
    if (!onLoPage || !reportHeadline) return;
    reportHeadline({ label, value, supporting: sublabel ?? '' });
  }, [onLoPage, reportHeadline, label, value, sublabel]);

  return (
    <Box>
      <Paper
        id="calculator-results"
        ref={heroRef}
        elevation={0}
        sx={{
          p: 4,
          background: `linear-gradient(135deg, ${primary} 0%, ${dark} 100%)`,
          color: onColor,
          borderRadius: '12px !important',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: { xs: 88, sm: 100 },
        }}
      >
      {/* Decorative circles */}
      <Box
        sx={{
          position: 'absolute',
          top: -40,
          right: -40,
          width: 120,
          height: 120,
          borderRadius: '50%',
          bgcolor: 'rgba(255,255,255,0.1)',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: -20,
          right: 40,
          width: 60,
          height: 60,
          borderRadius: '50%',
          bgcolor: 'rgba(255,255,255,0.05)',
        }}
      />
      
      <Box role="status" aria-live="polite" aria-atomic="true">
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography 
          variant="h2" 
          sx={{ 
            fontWeight: 700, 
            fontSize: { xs: '2.5rem', md: '3.5rem' },
            lineHeight: 1.1,
            mb: 1,
          }}
        >
          {value}
        </Typography>
        {sublabel && (
          <Typography variant="body2" sx={{ color: onColor, opacity: 0.92 }}>
            {sublabel}
          </Typography>
        )}
        {secondary && (
          <Typography
            variant="body2"
            data-hero-secondary
            sx={{ color: onColor, opacity: 0.85, mt: 1.5, pt: 1.5, borderTop: '1px solid rgba(255,255,255,0.25)', fontSize: '0.8rem' }}
          >
            {secondary}
          </Typography>
        )}
      </Box>
      {trend && trendLabel && (
        <Chip
          icon={trend === 'up' ? <TrendingUp /> : trend === 'down' ? <TrendingDown /> : undefined}
          label={trendLabel}
          size="small"
          sx={{
            mt: 2,
            bgcolor: 'white',
            color: 'primary.dark',
            fontWeight: 600,
            '& .MuiChip-icon': { color: 'primary.dark' },
          }}
        />
      )}
      </Paper>
      {onLoPage ? (
        <Box sx={{ mt: 0.5 }}>
          <LoShareResultButton />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, lineHeight: 1.45 }}>
            {SHARE_ILLUSTRATION_LINE}
          </Typography>
        </Box>
      ) : null}
      <StickyResultBar label={label} value={value} watchRef={heroRef} />
    </Box>
  );
}

/**
 * Wraps a custom headline (calculators that don't use HeroMetric, e.g. DTI)
 * so the mobile sticky bar still has a live value and a scroll target.
 */
export function StickyResultAnchor({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: ReactNode;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const onLoPage = useIsLoPage();
  const reportHeadline = useReportLoHeadline();

  useEffect(() => {
    if (!onLoPage || !reportHeadline) return;
    reportHeadline({ label, value, supporting: '' });
  }, [onLoPage, reportHeadline, label, value]);

  return (
    <Box id="calculator-results" ref={anchorRef} sx={{ scrollMarginTop: { xs: 88, sm: 100 } }}>
      {children}
      {onLoPage ? <LoShareResultButton /> : null}
      <StickyResultBar label={label} value={value} watchRef={anchorRef} />
    </Box>
  );
}

// ============================================
// METRIC CARD - Secondary important numbers
// ============================================
export type MetricCardColor =
  | 'accent'
  | 'neutral'
  | 'savings'
  | 'cost'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error';

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  icon?: ReactNode;
  /** Visual role. Surfaces stay neutral; color is reserved for meaning. */
  color?: MetricCardColor;
}

function metricValueColor(color: MetricCardColor): string {
  if (color === 'savings' || color === 'success') return 'result.savingsText';
  if (color === 'accent') return 'result.accentText';
  return 'text.primary';
}

export function MetricCard({ label, value, sublabel, icon, color = 'neutral' }: MetricCardProps) {
  const valueColor = metricValueColor(color);

  return (
    <Paper
      elevation={0}
      data-metric-card=""
      sx={{
        p: 3,
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'result.border',
        bgcolor: 'result.surface',
        height: '100%',
        minWidth: 0,
      }}
    >
      <Stack direction="row" spacing={2} alignItems="flex-start">
        {icon && (
          <Avatar sx={{ bgcolor: 'grey.600', width: 40, height: 40 }}>
            {icon}
          </Avatar>
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 500, lineHeight: 1.4 }}>
            {label}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, color: valueColor, overflowWrap: 'anywhere' }}>
            {value}
          </Typography>
          {sublabel && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>
              {sublabel}
            </Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

// ============================================
// BREAKDOWN ROW - Line items with visual bars
// ============================================
interface BreakdownRowProps {
  label: string;
  value: string;
  percentage?: number;
  color?: string;
}

export function BreakdownRow({ label, value, percentage, color = '#196bc0' }: BreakdownRowProps) {
  return (
    <Box sx={{ mb: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {value}
        </Typography>
      </Stack>
      {percentage !== undefined && (
        <LinearProgress
          variant="determinate"
          value={percentage}
          sx={{
            height: 8,
            borderRadius: '4px',
            bgcolor: 'grey.200',
            '& .MuiLinearProgress-bar': {
              bgcolor: color,
              borderRadius: '4px',
            },
          }}
        />
      )}
    </Box>
  );
}

// ============================================
// INSIGHT CALLOUT - Important takeaways
// ============================================
interface InsightCalloutProps {
  type: 'info' | 'success' | 'warning' | 'tip';
  title?: string;
  children: ReactNode;
}

export function InsightCallout({ type, title, children }: InsightCalloutProps) {
  const config = {
    info: { icon: <Info />, bg: '#EBF5FF', border: '#196bc0', color: '#0F4F8F' },
    success: { icon: <CheckCircle />, bg: '#F0FDF4', border: '#22C55E', color: '#15803D' },
    warning: { icon: <Warning />, bg: '#FFFBEB', border: '#F59E0B', color: '#B45309' },
    tip: { icon: <Lightbulb />, bg: '#FDF4FF', border: '#A855F7', color: '#7C3AED' },
  };
  const c = config[type];

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: '10px',
        bgcolor: c.bg,
        border: '1px solid',
        borderColor: c.border,
      }}
    >
      <Stack direction="row" spacing={2} alignItems="flex-start">
        <Avatar sx={{ bgcolor: c.border, width: 36, height: 36 }}>
          {c.icon}
        </Avatar>
        <Box sx={{ flex: 1 }}>
          {title && (
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: c.color, mb: 0.5 }}>
              {title}
            </Typography>
          )}
          <Typography variant="body2" sx={{ color: c.color }}>
            {children}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

// ============================================
// COMPARISON CARD - Side by side comparison
// ============================================
interface ComparisonItem {
  label: string;
  value: string;
  sublabel?: string;
}

interface ComparisonCardProps {
  title: string;
  left: ComparisonItem;
  right: ComparisonItem;
  winner?: 'left' | 'right' | 'tie';
}

export function ComparisonCard({ title, left, right, winner }: ComparisonCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ p: 2, bgcolor: 'grey.50', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
      </Box>
      <Stack direction="row" divider={<Divider orientation="vertical" flexItem />}>
        <Box
          sx={{
            flex: 1,
            p: 3,
            textAlign: 'center',
            bgcolor: winner === 'left' ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
          }}
        >
          {winner === 'left' && (
            <Chip label="Better" size="small" color="success" sx={{ mb: 1 }} />
          )}
          <Typography variant="caption" color="text.secondary" display="block">
            {left.label}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, my: 0.5 }}>
            {left.value}
          </Typography>
          {left.sublabel && (
            <Typography variant="caption" color="text.secondary">
              {left.sublabel}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            flex: 1,
            p: 3,
            textAlign: 'center',
            bgcolor: winner === 'right' ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
          }}
        >
          {winner === 'right' && (
            <Chip label="Better" size="small" color="success" sx={{ mb: 1 }} />
          )}
          <Typography variant="caption" color="text.secondary" display="block">
            {right.label}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, my: 0.5 }}>
            {right.value}
          </Typography>
          {right.sublabel && (
            <Typography variant="caption" color="text.secondary">
              {right.sublabel}
            </Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

// ============================================
// RESULTS SECTION - Container with title
// ============================================
interface ResultsSectionProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

function ResultsSectionBody({
  title,
  subtitle,
  children,
  marker,
  hiddenFromMd = false,
}: ResultsSectionProps & {
  /** Present only on the loan officer copies, so public pages keep the original markup. */
  marker?: 'flow' | 'column';
  /** In-flow copy is hidden from the md breakpoint up. The column copy is shown there instead. */
  hiddenFromMd?: boolean;
}) {
  return (
    <Box
      {...(marker ? { 'data-lo-key-insights': marker } : {})}
      sx={{
        mb: 4,
        ...(marker ? { minWidth: 0, maxWidth: '100%' } : {}),
        ...(hiddenFromMd ? { display: { xs: 'block' as const, md: 'none' as const } } : {}),
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {subtitle}
        </Typography>
      )}
      {children}
    </Box>
  );
}

export function ResultsSection({ title, subtitle, children }: ResultsSectionProps) {
  const placement = useLoKeyInsightsPlacement();
  // Two copies, one per breakpoint. The hidden copy uses display:none so
  // users and screen readers get the section once.
  if (placement && isLoKeyInsightsSection(title)) {
    return (
      <>
        <ResultsSectionBody title={title} subtitle={subtitle} marker="flow" hiddenFromMd>
          {children}
        </ResultsSectionBody>
        {placement.slot
          ? createPortal(
              <ResultsSectionBody title={title} subtitle={subtitle} marker="column">
                {children}
              </ResultsSectionBody>,
              placement.slot,
            )
          : null}
      </>
    );
  }

  return (
    <ResultsSectionBody title={title} subtitle={subtitle}>
      {children}
    </ResultsSectionBody>
  );
}

// ============================================
// EMPTY STATE - Before calculation
// ============================================
export function EmptyResultsState() {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 6,
        borderRadius: '10px',
        border: '2px dashed',
        borderColor: 'divider',
        textAlign: 'center',
        bgcolor: 'grey.50',
      }}
    >
      <Box
        sx={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          bgcolor: 'primary.light',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mx: 'auto',
          mb: 3,
        }}
      >
        <TrendingUp sx={{ fontSize: 40, color: 'primary.main' }} />
      </Box>
      <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
        Your Results Will Appear Here
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300, mx: 'auto' }}>
        Adjust the inputs on the left and watch your personalized analysis update in real time.
      </Typography>
    </Paper>
  );
}
