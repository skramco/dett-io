'use client';

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import type { PublicLoProfile } from '@/lib/lo/display';
import type { ShareInputs } from '@/lib/lo/share';

export interface LoShareHeadline {
  label: string;
  value: string;
  supporting: string;
}

interface LoPageContextValue {
  profile: PublicLoProfile;
  slug: string;
  widgetOwnsIllustrationLabel: boolean;
  retainIllustrationLabel: () => void;
  releaseIllustrationLabel: () => void;
  sharedInputs: ShareInputs | null;
  /** The page draws its own mobile bar, so calculator widgets skip theirs (property flyers). */
  pageOwnsStickyBar: boolean;
  headline: LoShareHeadline | null;
  calculatorSlug: string | null;
  inputs: ShareInputs | null;
  reportHeadline: (headline: LoShareHeadline) => void;
  reportInputs: (calculatorSlug: string, inputs: ShareInputs) => void;
  shareOpen: boolean;
  openShare: (() => void) | null;
  closeShare: () => void;
}

const LoPageContext = createContext<LoPageContextValue | null>(null);

function sameInputs(left: ShareInputs | null, right: ShareInputs): boolean {
  if (!left) return false;
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  return rightKeys.every((key) => left[key] === right[key]);
}

export function LoPageProvider({
  profile,
  slug,
  sharedInputs = null,
  pageOwnsStickyBar = false,
  children,
}: {
  profile: PublicLoProfile;
  slug: string;
  sharedInputs?: ShareInputs | null;
  pageOwnsStickyBar?: boolean;
  children: ReactNode;
}) {
  const [owners, setOwners] = useState(0);
  const [headline, setHeadline] = useState<LoShareHeadline | null>(null);
  const [calculatorSlug, setCalculatorSlug] = useState<string | null>(null);
  const [inputs, setInputs] = useState<ShareInputs | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const retainIllustrationLabel = useCallback(() => {
    setOwners((count) => count + 1);
  }, []);
  const releaseIllustrationLabel = useCallback(() => {
    setOwners((count) => Math.max(0, count - 1));
  }, []);
  const reportHeadline = useCallback((next: LoShareHeadline) => {
    setHeadline((current) =>
      current &&
      current.label === next.label &&
      current.value === next.value &&
      current.supporting === next.supporting
        ? current
        : next,
    );
  }, []);
  const reportInputs = useCallback((nextSlug: string, nextInputs: ShareInputs) => {
    setCalculatorSlug((current) => (current === nextSlug ? current : nextSlug));
    setInputs((current) => (sameInputs(current, nextInputs) ? current : nextInputs));
  }, []);
  const openShare = useCallback(() => setShareOpen(true), []);
  const closeShare = useCallback(() => setShareOpen(false), []);
  const value = useMemo(
    () => ({
      profile,
      slug,
      widgetOwnsIllustrationLabel: owners > 0,
      retainIllustrationLabel,
      releaseIllustrationLabel,
      sharedInputs,
      pageOwnsStickyBar,
      headline,
      calculatorSlug,
      inputs,
      reportHeadline,
      reportInputs,
      shareOpen,
      // Free pages have no save and share. Buttons that read null hide themselves.
      openShare: profile.canShare === false ? null : openShare,
      closeShare,
    }),
    [
      profile,
      slug,
      owners,
      retainIllustrationLabel,
      releaseIllustrationLabel,
      sharedInputs,
      pageOwnsStickyBar,
      headline,
      calculatorSlug,
      inputs,
      reportHeadline,
      reportInputs,
      shareOpen,
      openShare,
      closeShare,
    ],
  );

  return <LoPageContext.Provider value={value}>{children}</LoPageContext.Provider>;
}

export function useIsLoPage(): boolean {
  return useContext(LoPageContext) !== null;
}

export function usePageOwnsStickyBar(): boolean {
  return useContext(LoPageContext)?.pageOwnsStickyBar ?? false;
}

export function useLoPageProfile(): PublicLoProfile | null {
  return useContext(LoPageContext)?.profile ?? null;
}

export function useLoPageSlug(): string {
  return useContext(LoPageContext)?.slug ?? '';
}

export function useLoSharedInputs(): ShareInputs | null {
  return useContext(LoPageContext)?.sharedInputs ?? null;
}

export function useWidgetOwnsIllustrationLabel(): boolean {
  return useContext(LoPageContext)?.widgetOwnsIllustrationLabel ?? false;
}

export function useLoShareState() {
  const page = useContext(LoPageContext);
  return {
    profile: page?.profile ?? null,
    slug: page?.slug ?? '',
    headline: page?.headline ?? null,
    calculatorSlug: page?.calculatorSlug ?? null,
    inputs: page?.inputs ?? null,
    shareOpen: page?.shareOpen ?? false,
    openShare: page?.openShare ?? null,
    closeShare: page?.closeShare ?? null,
  };
}

export function useOpenLoShare(): (() => void) | null {
  return useContext(LoPageContext)?.openShare ?? null;
}

export function useReportLoHeadline(): ((headline: LoShareHeadline) => void) | null {
  return useContext(LoPageContext)?.reportHeadline ?? null;
}

export function useReportLoInputs(): ((calculatorSlug: string, inputs: ShareInputs) => void) | null {
  return useContext(LoPageContext)?.reportInputs ?? null;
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
