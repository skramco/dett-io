'use client';

import { Box } from '@mui/material';
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';
import { LoCalculatorGroups } from '@/components/lo/LoCalculatorGroups';
import { nextBoundedIndex, type LoNavGroup } from '@/lib/lo/calculatorNav';

function focusableItems(root: HTMLElement): HTMLButtonElement[] {
  return [...root.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
}

export function LoCalculatorMenu({
  open,
  groups,
  activeSlug,
  menuId,
  labelledBy,
  moreButtonRef,
  onSelect,
  onDismiss,
}: {
  open: boolean;
  groups: readonly LoNavGroup[];
  activeSlug: string;
  menuId: string;
  labelledBy: string;
  moreButtonRef: RefObject<HTMLButtonElement | null>;
  onSelect: (slug: string) => void;
  onDismiss: (restoreFocus: boolean) => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const root = menuRef.current;
    if (!root) return;
    const current =
      root.querySelector<HTMLButtonElement>('[aria-current="true"]') ??
      root.querySelector<HTMLButtonElement>('[role="menuitem"]');
    current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target)) return;
      if (moreButtonRef.current?.contains(target)) return;
      const element = target instanceof Element ? target : target.parentElement;
      const onTab = Boolean(element?.closest('[role="tab"]'));
      onDismiss(!onTab);
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onDismiss(true);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open, moreButtonRef, onDismiss]);

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = focusableItems(event.currentTarget);
    if (items.length === 0) return;
    const current = items.findIndex((item) => item === document.activeElement);
    const index = current === -1 ? 0 : current;

    const next = nextBoundedIndex(index, items.length, event.key, {
      next: ['ArrowDown'],
      previous: ['ArrowUp'],
    });
    if (next == null) return;
    event.preventDefault();
    const item = items[next];
    item?.focus();
    item?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <Box
      ref={menuRef}
      id={menuId}
      role="menu"
      aria-labelledby={labelledBy}
      hidden={!open}
      onKeyDown={onMenuKeyDown}
      sx={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        zIndex: 10,
        width: 340,
        maxWidth: 'min(340px, calc(100vw - 32px))',
        maxHeight: 'min(70vh, 520px)',
        overflowY: 'auto',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '8px',
        boxShadow: '0 12px 40px rgba(17, 24, 39, 0.14)',
        py: 0.5,
      }}
    >
      <LoCalculatorGroups
        groups={groups}
        activeSlug={activeSlug}
        idPrefix={menuId}
        itemRole="menuitem"
        onSelect={onSelect}
      />
    </Box>
  );
}
