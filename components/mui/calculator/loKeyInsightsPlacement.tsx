'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

/**
 * Section titles that loan officer calculators use for the insight cards.
 * "Insights" is the same block on the two calculators that do not say "Key Insights".
 */
const LO_KEY_INSIGHTS_SECTION_TITLES = ['Key Insights', 'Insights'] as const;

export function isLoKeyInsightsSection(title: string): boolean {
  return (LO_KEY_INSIGHTS_SECTION_TITLES as readonly string[]).includes(title);
}

interface LoKeyInsightsPlacement {
  /** Desktop mount point under the inputs. Null until the left column exists. */
  slot: HTMLElement | null;
}

const LoKeyInsightsPlacementContext = createContext<LoKeyInsightsPlacement | null>(null);

export function LoKeyInsightsPlacementProvider({
  slot,
  children,
}: {
  slot: HTMLElement | null;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ slot }), [slot]);
  return <LoKeyInsightsPlacementContext.Provider value={value}>{children}</LoKeyInsightsPlacementContext.Provider>;
}

export function useLoKeyInsightsPlacement(): LoKeyInsightsPlacement | null {
  return useContext(LoKeyInsightsPlacementContext);
}
