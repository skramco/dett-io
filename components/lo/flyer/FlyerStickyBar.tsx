'use client';

import { Box } from '@mui/material';
import { useEffect, useState } from 'react';
import { formatCurrency } from '@/lib/format';
import type { FlyerAffordability } from '@/lib/lo/flyerPayment';

function money(value: number): string {
  return formatCurrency(Math.round(value));
}

/** The bar's words, kept apart from layout so tests can read them. */
export function flyerStickyBarCopy(affordability: FlyerAffordability, downPercent: number): {
  label: string;
  value: string;
  action: string;
} {
  const needed = `${money(affordability.incomeNeeded)}/yr`;
  if (affordability.kind === 'covers') {
    return { label: 'Your income fits this home', value: `Needs about ${needed}`, action: 'See cost' };
  }
  if (affordability.kind === 'short') {
    return { label: `About ${money(affordability.gap)}/yr short`, value: `Needs about ${needed}`, action: 'Adjust' };
  }
  return { label: `Income to afford this home, ${downPercent}% down`, value: `About ${needed}`, action: 'Check mine' };
}

/**
 * Mobile-only bar on a property flyer. It speaks about the home on screen:
 * the yearly income this price takes with the down payment shown, and once
 * the buyer enters their income, whether it covers that. Tapping the bar or
 * its button goes to the flyer's own calculator.
 */
export function FlyerStickyBar({
  affordability,
  downPercent,
  onOpen,
}: {
  affordability: FlyerAffordability;
  downPercent: number;
  onOpen: () => void;
}) {
  const [editing, setEditing] = useState(false);

  // Hide while the buyer types, so the bar never covers the field or rides the keyboard.
  useEffect(() => {
    const sync = () => {
      const el = document.activeElement;
      setEditing(!!el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA'));
    };
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', sync);
    return () => {
      document.removeEventListener('focusin', sync);
      document.removeEventListener('focusout', sync);
    };
  }, []);

  const copy = flyerStickyBarCopy(affordability, downPercent);
  const tone = affordability.kind === 'covers' ? '#0A5C33' : affordability.kind === 'short' ? '#8A4B00' : null;

  return (
    <Box
      data-flyer-sticky-bar=""
      data-verdict={affordability.kind}
      sx={{
        display: { xs: 'flex', sm: 'none' },
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1100,
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        pt: 1.25,
        pb: 'calc(10px + env(safe-area-inset-bottom, 0px))',
        borderRadius: '12px 12px 0 0',
        bgcolor: 'var(--b)',
        color: 'var(--bo)',
        boxShadow: '0 -4px 16px rgba(11,13,18,.18)',
        transform: editing ? 'translateY(110%)' : 'translateY(0)',
        visibility: editing ? 'hidden' : 'visible',
        transition: 'transform 0.2s ease, visibility 0.2s',
      }}
    >
      <Box
        component="button"
        type="button"
        onClick={onOpen}
        aria-label={`${copy.label}. ${copy.value}. Estimate, before other debts. Open the calculator`}
        sx={{ flex: 1, minWidth: 0, border: 0, p: 0, bgcolor: 'transparent', color: 'inherit', textAlign: 'left', font: 'inherit', cursor: 'pointer' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>
          {tone ? (
            <Box
              component="span"
              aria-hidden
              sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: '#fff', color: tone, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 900, flex: 'none' }}
            >
              {affordability.kind === 'covers' ? '✓' : '!'}
            </Box>
          ) : null}
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {copy.label}
          </Box>
        </Box>
        <Box sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>{copy.value}</Box>
        <Box sx={{ fontSize: 11, opacity: 0.85 }}>Estimate, before other debts</Box>
      </Box>
      <Box
        component="button"
        type="button"
        onClick={onOpen}
        tabIndex={-1}
        aria-hidden
        sx={{
          height: 42,
          px: 1.75,
          borderRadius: '6px',
          border: '1.5px solid currentColor',
          bgcolor: 'transparent',
          color: 'inherit',
          font: 'inherit',
          fontWeight: 700,
          fontSize: 14,
          cursor: 'pointer',
          flexShrink: 0,
          whiteSpace: 'nowrap',
        }}
      >
        {copy.action}
      </Box>
    </Box>
  );
}
