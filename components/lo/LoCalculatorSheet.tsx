'use client';

import { Close } from '@mui/icons-material';
import { Box } from '@mui/material';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { LoCalculatorGroups } from '@/components/lo/LoCalculatorGroups';
import type { LoNavGroup } from '@/lib/lo/calculatorNav';

function focusableElements(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')].filter(
    (element) => element.tabIndex !== -1 && element.getClientRects().length > 0,
  );
}

export function LoCalculatorSheet({
  open,
  groups,
  activeSlug,
  onSelect,
  onClose,
}: {
  open: boolean;
  groups: readonly LoNavGroup[];
  activeSlug: string;
  onSelect: (slug: string) => void;
  onClose: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const root = sheetRef.current;
    if (!root) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFirst = () => {
      const closeButton = root.querySelector<HTMLElement>('[data-lo-sheet-close]');
      (closeButton ?? focusableElements(root)[0] ?? root).focus();
    };
    focusFirst();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusableElements(root);
      if (items.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }
      if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!root.contains(event.target as Node)) focusFirst();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <Box
        onClick={onClose}
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          border: 0,
          bgcolor: 'rgba(17, 24, 39, 0.48)',
          zIndex: (theme) => theme.zIndex.modal,
        }}
      />
      <Box
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lo-calculator-sheet-title"
        tabIndex={-1}
        id="lo-calculator-sheet"
        sx={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: (theme) => theme.zIndex.modal + 1,
          display: 'flex',
          flexDirection: 'column',
          maxHeight: 'min(85vh, 720px)',
          bgcolor: 'background.paper',
          borderTopLeftRadius: '12px',
          borderTopRightRadius: '12px',
          boxShadow: '0 -8px 30px rgba(17, 24, 39, 0.18)',
          outline: 'none',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            pl: 2,
            pr: 1,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box id="lo-calculator-sheet-title" sx={{ fontSize: 18, fontWeight: 700 }}>
            More calculators
          </Box>
          <Box
            component="button"
            type="button"
            data-lo-sheet-close
            aria-label="Close"
            onClick={onClose}
            sx={{
              minWidth: 48,
              minHeight: 48,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: 0,
              bgcolor: 'transparent',
              color: 'text.primary',
              cursor: 'pointer',
              borderRadius: '6px',
              '&:focus-visible': { outline: '3px solid #111827', outlineOffset: -3 },
            }}
          >
            <Close />
          </Box>
        </Box>
        <Box sx={{ overflowY: 'auto', pb: 'env(safe-area-inset-bottom)' }}>
          <LoCalculatorGroups
            groups={groups}
            activeSlug={activeSlug}
            idPrefix="lo-calculator-sheet"
            itemRole="button"
            onSelect={onSelect}
          />
        </Box>
      </Box>
    </>,
    document.body,
  );
}
