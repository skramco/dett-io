'use client';

import { Box } from '@mui/material';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { LoActiveCalculator } from '@/components/lo/LoActiveCalculator';
import { LoCalculatorNav } from '@/components/lo/LoCalculatorNav';
import {
  buildLoCalculatorNav,
  hrefForActiveCalculator,
  parseCalculatorHash,
  resolveActiveCalculator,
  syncedCalculatorLocation,
  toNavCalculators,
  type LoPickInput,
} from '@/lib/lo/calculatorNav';
import { AFFORDABILITY_CALCULATOR_SLUG } from '@/lib/lo/profile';

const SERVER_LOCATION = 'server';

function readLocation(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

let cachedLocation = '';
const locationListeners = new Set<() => void>();

function getLocationSnapshot(): string {
  const next = readLocation();
  if (next !== cachedLocation) cachedLocation = next;
  return cachedLocation;
}

function subscribeToLocation(listener: () => void): () => void {
  locationListeners.add(listener);
  const sync = () => {
    cachedLocation = readLocation();
    listener();
  };
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  return () => {
    locationListeners.delete(listener);
    window.removeEventListener('hashchange', sync);
    window.removeEventListener('popstate', sync);
  };
}

function writeCalculatorUrl(mode: 'push' | 'replace', href: string) {
  if (typeof window === 'undefined' || href === readLocation()) return;
  const state = { loCalculator: true };
  if (mode === 'push') window.history.pushState(state, '', href);
  else window.history.replaceState(state, '', href);
  cachedLocation = readLocation();
  locationListeners.forEach((listener) => listener());
}

function focusVisibleTab(slug: string): boolean {
  const tabs = document.querySelectorAll<HTMLElement>(`[data-lo-tab="${slug}"]`);
  for (const tab of tabs) {
    if (tab.getClientRects().length > 0) {
      tab.focus();
      return true;
    }
  }
  return false;
}

function hashFromLocation(locationKey: string): string {
  const hashIndex = locationKey.indexOf('#');
  return hashIndex >= 0 ? locationKey.slice(hashIndex) : '';
}

/**
 * Calculator switcher for one loan officer.
 * editorHint is the loan officer preview only. Visitors never see reorder instructions.
 */
export function LoCalculatorWorkspace({
  picks,
  initialSlug = null,
  editorHint = false,
  onOpen,
}: {
  picks: readonly LoPickInput[];
  initialSlug?: string | null;
  editorHint?: boolean;
  /** Called when a visitor picks a calculator. Analytics only. */
  onOpen?: (slug: string) => void;
}) {
  const calculators = useMemo(() => toNavCalculators(picks), [picks]);
  const slugs = useMemo(() => calculators.map((calculator) => calculator.slug), [calculators]);
  const locationKey = useSyncExternalStore(subscribeToLocation, getLocationSnapshot, () => SERVER_LOCATION);
  const resolved = locationKey !== SERVER_LOCATION;
  const [preferInitial, setPreferInitial] = useState(Boolean(initialSlug));
  const hash = resolved ? hashFromLocation(locationKey) : '';
  const explicitSlug = parseCalculatorHash(hash);
  const seededSlug =
    !explicitSlug && preferInitial && initialSlug && slugs.includes(initialSlug) ? initialSlug : null;
  const activeSlug = resolved
    ? resolveActiveCalculator(explicitSlug ? hash : seededSlug ? `#${seededSlug}` : '', slugs)
    : (seededSlug ?? slugs[0] ?? AFFORDABILITY_CALCULATOR_SLUG);
  const model = useMemo(() => buildLoCalculatorNav(calculators, activeSlug), [calculators, activeSlug]);
  const focusSlug = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!resolved) return;
    const currentHash = parseCalculatorHash(window.location.hash);
    if (!currentHash && preferInitial && initialSlug && slugs.includes(initialSlug)) {
      const href = hrefForActiveCalculator(window.location.href, initialSlug);
      if (href !== readLocation()) writeCalculatorUrl('replace', href);
      return;
    }
    const synced = syncedCalculatorLocation(window.location.href, slugs);
    if (synced.href !== readLocation()) writeCalculatorUrl('replace', synced.href);
  }, [resolved, slugs, locationKey, preferInitial, initialSlug]);

  useEffect(() => {
    if (!focusSlug.current) return;
    if (focusVisibleTab(focusSlug.current)) focusSlug.current = null;
  }, [activeSlug, model]);

  if (calculators.length === 0) return null;

  const selectCalculator = (slug: string) => {
    if (!slugs.includes(slug)) return;
    if (slug !== model.activeSlug) onOpen?.(slug);
    setPreferInitial(false);
    focusSlug.current = slug;
    const next = hrefForActiveCalculator(window.location.href, slug);
    if (next !== readLocation()) writeCalculatorUrl('push', next);
    else focusVisibleTab(slug);
  };

  const active = model.ordered.find((calculator) => calculator.slug === model.activeSlug);

  return (
    <Box data-lo-calculator-workspace="" data-active-calculator={model.activeSlug}>
      <LoCalculatorNav model={model} onSelect={selectCalculator} />
      {editorHint && model.showMore ? (
        <Box sx={{ mt: 1.5, fontSize: 13, color: 'text.secondary' }}>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            Your first 4 picks show as tabs, with Affordability always first. The other {model.desktopMoreCount} go
            under More calculators. Reorder in Calculators to choose which 4 show.
          </Box>
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            Your first 4 picks show as tabs, with Affordability always first. The other {model.desktopMoreCount} go
            under More calculators. Reorder in Calculators to choose which 4 show. On a phone, only Affordability and
            the active calculator show.
          </Box>
        </Box>
      ) : null}
      <Box role="tabpanel" id="lo-calculator-panel" aria-label={active?.name ?? 'Calculator'}>
        {resolved ? <LoActiveCalculator slug={model.activeSlug} /> : null}
      </Box>
    </Box>
  );
}
