'use client';

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import type { PublicLoProfile } from '@/lib/lo/display';

interface LoPageContextValue {
  profile: PublicLoProfile;
  widgetOwnsIllustrationLabel: boolean;
  retainIllustrationLabel: () => void;
  releaseIllustrationLabel: () => void;
}

const LoPageContext = createContext<LoPageContextValue | null>(null);

export function LoPageProvider({ profile, children }: { profile: PublicLoProfile; children: ReactNode }) {
  const [owners, setOwners] = useState(0);
  const retainIllustrationLabel = useCallback(() => {
    setOwners((count) => count + 1);
  }, []);
  const releaseIllustrationLabel = useCallback(() => {
    setOwners((count) => Math.max(0, count - 1));
  }, []);
  const value = useMemo(
    () => ({
      profile,
      widgetOwnsIllustrationLabel: owners > 0,
      retainIllustrationLabel,
      releaseIllustrationLabel,
    }),
    [profile, owners, retainIllustrationLabel, releaseIllustrationLabel],
  );

  return <LoPageContext.Provider value={value}>{children}</LoPageContext.Provider>;
}

export function useIsLoPage(): boolean {
  return useContext(LoPageContext) !== null;
}

export function useLoPageProfile(): PublicLoProfile | null {
  return useContext(LoPageContext)?.profile ?? null;
}

export function useWidgetOwnsIllustrationLabel(): boolean {
  return useContext(LoPageContext)?.widgetOwnsIllustrationLabel ?? false;
}

/** The mounted calculator widget owns the illustration label, so the page shell does not stack a second one. */
export function useRetainLoIllustrationLabel(active: boolean): void {
  const page = useContext(LoPageContext);
  const retain = page?.retainIllustrationLabel;
  const release = page?.releaseIllustrationLabel;
  useLayoutEffect(() => {
    if (!active || !retain || !release) return;
    retain();
    return () => release();
  }, [active, retain, release]);
}
