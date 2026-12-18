'use client';

import { Box } from '@mui/material';
import { Children, cloneElement, isValidElement, useCallback, useState, type ReactElement, type ReactNode } from 'react';
import { LoIllustrationLabel } from '@/components/lo/LoIllustrationLabel';
import { calculatorBodySx } from '@/components/mui/calculator/calculatorBodySx';
import { LoKeyInsightsPlacementProvider } from '@/components/mui/calculator/loKeyInsightsPlacement';
import { useLoPageProfile, useRetainLoIllustrationLabel } from '@/lib/lo/pageContext';

/**
 * Calculator body for a loan officer page.
 * Site header, footer, related calculators, and embed attribution stay out.
 * The page shell already supplies the main landmark and content width.
 * The Section 3 label stays directly above the active calculator.
 *
 * Side-by-side columns start at the theme md breakpoint. Below md the
 * calculator stacks in one column.
 */
export function LoCalculatorFrame({
  children,
  calculatorSlug,
  assumptions,
  math,
  disclaimer,
  relocateKeyInsights = false,
}: {
  children: ReactNode;
  calculatorSlug?: string;
  assumptions?: ReactNode;
  math?: ReactNode;
  disclaimer?: ReactNode;
  /**
   * Opt in on loan officer pages only. From md up, Key Insights and the tip
   * cards in that section render under the inputs. Below md they stay after
   * the results. Public calculator pages leave this off.
   */
  relocateKeyInsights?: boolean;
}) {
  const profile = useLoPageProfile();
  useRetainLoIllustrationLabel(profile !== null);
  const [insightsSlot, setInsightsSlot] = useState<HTMLElement | null>(null);
  const bindInsightsSlot = useCallback((node: HTMLDivElement | null) => {
    setInsightsSlot((current) => (current === node ? current : node));
  }, []);

  const insightsAnchor = relocateKeyInsights ? (
    <Box
      key="lo-key-insights"
      ref={bindInsightsSlot}
      data-lo-insights-slot=""
      sx={(theme) => ({
        display: 'none',
        minWidth: 0,
        maxWidth: '100%',
        [theme.breakpoints.up('md')]: {
          display: 'block',
          mt: 1,
        },
        '&:empty': {
          display: 'none',
          mt: 0,
        },
      })}
    />
  ) : null;

  const frame = (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {assumptions}
      <Box sx={{ flex: 1, pt: { xs: 2, md: 2.5 } }}>
        <Box
          sx={(theme) => ({
            ...calculatorBodySx(16),
            '& .MuiPaper-root': {
              borderRadius: '10px',
              boxShadow: '0 1px 3px rgba(11,13,18,.08)',
              border: '1px solid',
              borderColor: 'divider',
            },
            '& .MuiOutlinedInput-root, & .MuiButton-root': {
              borderRadius: '6px',
            },
            '& input, & select': {
              borderRadius: '6px',
            },
            [theme.breakpoints.up('md')]: {
              '& [data-pdf-capture] > .MuiGrid-container': {
                flexWrap: 'nowrap',
                alignItems: 'flex-start',
              },
              '& [data-pdf-capture] > .MuiGrid-container > .MuiGrid-root:nth-of-type(1)': {
                flex: '1 1 auto !important',
                width: 'auto !important',
                maxWidth: 'none !important',
                minWidth: '0 !important',
              },
              '& [data-pdf-capture] > .MuiGrid-container > .MuiGrid-root:nth-of-type(2)': {
                flex: '0 0 420px !important',
                width: '420px !important',
                maxWidth: '420px !important',
                position: 'sticky',
                top: 16,
                alignSelf: 'flex-start',
              },
              // The results column is fixed at 420px here, so the public pages'
              // 4-up metric row (sm: 3) leaves each card about 95px wide. Show
              // the metric cards 2 per row instead; a lone last card spans the row.
              '& [data-pdf-capture] > .MuiGrid-container > .MuiGrid-root:nth-of-type(2) .MuiGrid-root:has(> [data-metric-card])': {
                width: 'calc(50% - var(--Grid-parent-columnSpacing) / 2) !important',
                flexBasis: 'auto !important',
                maxWidth: 'none !important',
              },
              '& [data-pdf-capture] > .MuiGrid-container > .MuiGrid-root:nth-of-type(2) .MuiGrid-root:has(> [data-metric-card]):last-child:nth-child(odd)': {
                width: '100% !important',
              },
            },
          })}
        >
          {profile ? (
            <LoIllustrationLabel profile={profile} calculatorSlug={calculatorSlug ?? null} />
          ) : null}
          <Box data-pdf-capture>
            {relocateKeyInsights && insightsAnchor
              ? withLeftColumnInsightsSlot(children, insightsAnchor)
              : children}
          </Box>
        </Box>
        {math}
      </Box>
      {disclaimer}
    </Box>
  );

  if (!relocateKeyInsights) return frame;

  return <LoKeyInsightsPlacementProvider slot={insightsSlot}>{frame}</LoKeyInsightsPlacementProvider>;
}

function hasInputsClass(className: unknown): boolean {
  return typeof className === 'string' && className.split(/\s+/).includes('calculator-inputs');
}

function containsInputs(node: ReactNode): boolean {
  if (!isValidElement<{ className?: unknown; children?: ReactNode }>(node)) return false;
  if (hasInputsClass(node.props.className)) return true;
  return Children.toArray(node.props.children).some(containsInputs);
}

/** Puts the insights anchor inside the inputs column, under the inputs card. */
export function withLeftColumnInsightsSlot(children: ReactNode, slot: ReactNode): ReactNode {
  if (!isValidElement<{ children?: ReactNode }>(children)) return children;
  const columns = Children.toArray(children.props.children);
  const leftIndex = columns.findIndex(containsInputs);
  const left = columns[leftIndex];
  if (leftIndex < 0 || !isValidElement<{ children?: ReactNode }>(left)) return children;
  const nextLeft = cloneElement(
    left,
    {},
    ...Children.toArray(left.props.children),
    slot,
  );
  const nextColumns = columns.slice();
  nextColumns[leftIndex] = nextLeft;
  return cloneElement(children as ReactElement<{ children?: ReactNode }>, {}, ...nextColumns);
}
