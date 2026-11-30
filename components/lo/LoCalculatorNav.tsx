'use client';

import { Box, useTheme } from '@mui/material';
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { LoCalculatorMenu } from '@/components/lo/LoCalculatorMenu';
import { LoCalculatorSheet } from '@/components/lo/LoCalculatorSheet';
import {
  LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT,
  nextBoundedIndex,
  type LoCalculatorNavModel,
  type LoNavTab,
} from '@/lib/lo/calculatorNav';

function focusIfVisible(element: HTMLElement | null | undefined) {
  if (!element || element.getClientRects().length === 0) return;
  element.focus();
}

function CalculatorTab({
  tab,
  tabs,
  index,
  selected,
  tabId,
  onSelect,
}: {
  tab: LoNavTab;
  tabs: readonly LoNavTab[];
  index: number;
  selected: boolean;
  tabId: string;
  onSelect: (slug: string) => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      role="tab"
      id={tabId}
      data-lo-tab={tab.calculator.slug}
      aria-selected={selected}
      aria-controls="lo-calculator-panel"
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(tab.calculator.slug)}
      onKeyDown={(event) => {
        const next = nextBoundedIndex(index, tabs.length, event.key, {
          next: ['ArrowRight'],
          previous: ['ArrowLeft'],
        });
        if (next == null) return;
        event.preventDefault();
        onSelect(tabs[next].calculator.slug);
      }}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        flexShrink: 0,
        px: 1.5,
        py: 0.75,
        minHeight: 40,
        borderRadius: 999,
        border: '1px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        bgcolor: selected ? 'primary.main' : 'background.paper',
        color: selected ? 'primary.contrastText' : 'text.primary',
        font: 'inherit',
        fontWeight: 700,
        fontSize: 14,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        '&:hover': {
          bgcolor: selected ? 'primary.dark' : 'grey.100',
        },
        '&:focus-visible': {
          outline: '3px solid #111827',
          outlineOffset: 2,
        },
      }}
    >
      <span>{tab.calculator.name}</span>
      {tab.startHere ? (
        <Box
          component="span"
          sx={{
            px: 0.75,
            py: 0.25,
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 700,
            lineHeight: 1.3,
            bgcolor: selected ? 'rgba(255,255,255,0.22)' : '#D1FAE5',
            color: selected ? 'inherit' : '#065F46',
          }}
        >
          Start here
        </Box>
      ) : null}
      {tab.fromMore ? (
        <Box component="span" sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.1, opacity: 0.92 }}>
          from More
        </Box>
      ) : null}
    </Box>
  );
}

function MoreButton({
  id,
  label,
  expanded,
  controls,
  popup,
  buttonRef,
  onClick,
}: {
  id: string;
  label: string;
  expanded: boolean;
  controls: string;
  popup: 'menu' | 'dialog';
  buttonRef: RefObject<HTMLButtonElement | null>;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      id={id}
      ref={buttonRef}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-haspopup={popup}
      onClick={onClick}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        px: 1.5,
        py: 0.75,
        minHeight: 40,
        borderRadius: 999,
        border: '1px solid',
        borderColor: expanded ? 'primary.main' : 'divider',
        bgcolor: 'background.paper',
        color: 'text.primary',
        font: 'inherit',
        fontWeight: 700,
        fontSize: 14,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        '&:hover': { bgcolor: 'grey.100' },
        '&:focus-visible': {
          outline: '3px solid #111827',
          outlineOffset: 2,
        },
      }}
    >
      {label}
    </Box>
  );
}

export function LoCalculatorNav({
  model,
  onSelect,
}: {
  model: LoCalculatorNavModel;
  onSelect: (slug: string) => void;
}) {
  const theme = useTheme();
  const reactId = useId();
  const menuId = `lo-calculator-menu-${reactId}`;
  const sheetId = 'lo-calculator-sheet';
  const desktopMoreId = `lo-more-desktop-${reactId}`;
  const mobileMoreId = `lo-more-mobile-${reactId}`;
  const desktopMoreRef = useRef<HTMLButtonElement>(null);
  const mobileMoreRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const returnSheetFocus = useRef(false);

  const dismissMenu = useCallback((restoreFocus: boolean) => {
    setMenuOpen(false);
    if (restoreFocus) focusIfVisible(desktopMoreRef.current);
  }, []);

  const closeSheet = useCallback(() => {
    returnSheetFocus.current = true;
    setSheetOpen(false);
  }, []);

  useEffect(() => {
    const query = theme.breakpoints.up(LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT).replace('@media ', '');
    const media = window.matchMedia(query);
    const close = () => {
      setMenuOpen(false);
      setSheetOpen(false);
    };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, [theme]);

  useEffect(() => {
    if (sheetOpen || !returnSheetFocus.current) return;
    returnSheetFocus.current = false;
    focusIfVisible(mobileMoreRef.current);
  }, [sheetOpen]);

  const choose = (slug: string) => {
    returnSheetFocus.current = false;
    setMenuOpen(false);
    setSheetOpen(false);
    onSelect(slug);
  };

  const tabRow = (tabs: readonly LoNavTab[], prefix: 'desktop' | 'mobile') => (
    <Box role="tablist" aria-label="Calculators" aria-orientation="horizontal" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {tabs.map((tab, index) => (
        <CalculatorTab
          key={`${prefix}-${tab.calculator.slug}`}
          tab={tab}
          tabs={tabs}
          index={index}
          selected={tab.calculator.slug === model.activeSlug}
          tabId={`lo-tab-${prefix}-${tab.calculator.slug}`}
          onSelect={choose}
        />
      ))}
    </Box>
  );

  return (
    <Box sx={{ mt: 2, position: 'relative', zIndex: menuOpen ? 20 : 'auto' }}>
      <Box sx={{ display: { xs: 'none', [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 'block' } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {tabRow(model.desktopTabs, 'desktop')}
          {model.showMore ? (
            <Box sx={{ position: 'relative' }}>
              <MoreButton
                id={desktopMoreId}
                label={`More calculators (${model.desktopMoreCount})`}
                expanded={menuOpen}
                controls={menuId}
                popup="menu"
                buttonRef={desktopMoreRef}
                onClick={() => setMenuOpen((open) => !open)}
              />
              <LoCalculatorMenu
                open={menuOpen}
                groups={model.desktopMenu}
                activeSlug={model.activeSlug}
                menuId={menuId}
                labelledBy={desktopMoreId}
                moreButtonRef={desktopMoreRef}
                onSelect={choose}
                onDismiss={dismissMenu}
              />
            </Box>
          ) : null}
        </Box>
      </Box>

      <Box sx={{ display: { xs: 'block', [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 'none' } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {tabRow(model.mobilePills, 'mobile')}
          {model.showMore ? (
            <MoreButton
              id={mobileMoreId}
              label={`More (${model.mobileMoreCount})`}
              expanded={sheetOpen}
              controls={sheetId}
              popup="dialog"
              buttonRef={mobileMoreRef}
              onClick={() => setSheetOpen(true)}
            />
          ) : null}
        </Box>
        <LoCalculatorSheet
          open={sheetOpen}
          groups={model.mobileSheet}
          activeSlug={model.activeSlug}
          onSelect={choose}
          onClose={closeSheet}
        />
      </Box>
    </Box>
  );
}
