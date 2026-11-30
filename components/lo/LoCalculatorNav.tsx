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
        justifyContent: 'center',
        gap: 1,
        flex: { xs: 'none', [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 1 },
        flexShrink: 0,
        minWidth: 'max-content',
        height: { xs: 40, [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 44 },
        px: { xs: 1.5, [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 2 },
        borderRadius: '10px',
        border: 0,
        bgcolor: selected ? 'primary.main' : 'transparent',
        color: selected ? 'primary.contrastText' : 'text.secondary',
        boxShadow: selected ? '0 1px 3px rgba(11,13,18,.08)' : 'none',
        font: 'inherit',
        fontWeight: 600,
        fontSize: { xs: 13.5, [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 14.5 },
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        '&:hover': {
          bgcolor: selected ? 'primary.dark' : 'action.hover',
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
            py: 0.125,
            borderRadius: 999,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            lineHeight: 1.4,
            bgcolor: selected ? 'rgba(255,255,255,0.22)' : 'brand.tint',
            color: selected ? 'inherit' : 'brand.text',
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
        px: { xs: 1.5, [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 2 },
        height: { xs: 40, [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 44 },
        borderRadius: '10px',
        border: 0,
        bgcolor: expanded ? 'brand.tint' : 'transparent',
        color: expanded ? 'brand.text' : 'text.secondary',
        font: 'inherit',
        fontWeight: 600,
        fontSize: { xs: 13.5, [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 14.5 },
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        '&:hover': { bgcolor: expanded ? 'brand.tint2' : 'action.hover' },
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

  const traySx = {
    display: 'flex',
    flexWrap: 'nowrap',
    gap: 0.75,
    alignItems: 'center',
    overflowX: 'auto',
    scrollbarWidth: 'none',
    bgcolor: 'background.paper',
    border: '1px solid',
    borderColor: 'divider',
    borderRadius: '14px',
    p: '5px',
    '&::-webkit-scrollbar': { display: 'none' },
  } as const;

  return (
    <Box sx={{ mt: 2, position: 'relative', zIndex: menuOpen ? 20 : 'auto' }}>
      <Box sx={{ display: { xs: 'none', [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 'block' }, position: 'relative' }}>
        <Box sx={traySx} role="tablist" aria-label="Calculators" aria-orientation="horizontal">
          {model.desktopTabs.map((tab, index) => (
            <CalculatorTab
              key={`desktop-${tab.calculator.slug}`}
              tab={tab}
              tabs={model.desktopTabs}
              index={index}
              selected={tab.calculator.slug === model.activeSlug}
              tabId={`lo-tab-desktop-${tab.calculator.slug}`}
              onSelect={choose}
            />
          ))}
          {model.showMore ? (
            <MoreButton
              id={desktopMoreId}
              label={`More calculators (${model.desktopMoreCount})`}
              expanded={menuOpen}
              controls={menuId}
              popup="menu"
              buttonRef={desktopMoreRef}
              onClick={() => setMenuOpen((open) => !open)}
            />
          ) : null}
        </Box>
        {model.showMore ? (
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
        ) : null}
      </Box>

      <Box
        sx={{
          display: { xs: 'block', [LO_CALCULATOR_NAV_DESKTOP_BREAKPOINT]: 'none' },
          '@media (max-width:599.95px)': {
            mx: -2,
            '& [role="tablist"]': {
              borderRadius: 0,
              borderLeft: 0,
              borderRight: 0,
              px: 1.25,
            },
          },
        }}
      >
        <Box sx={traySx} role="tablist" aria-label="Calculators" aria-orientation="horizontal">
          {model.mobilePills.map((tab, index) => (
            <CalculatorTab
              key={`mobile-${tab.calculator.slug}`}
              tab={tab}
              tabs={model.mobilePills}
              index={index}
              selected={tab.calculator.slug === model.activeSlug}
              tabId={`lo-tab-mobile-${tab.calculator.slug}`}
              onSelect={choose}
            />
          ))}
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
