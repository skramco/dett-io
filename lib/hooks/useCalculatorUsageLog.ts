'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { EMBED_CALCULATOR_SLUGS } from '@/lib/embed/catalog';
import { useIsEmbed } from '@/lib/embedContext';
import { bucketCalculatorInputs } from '@/lib/calculatorEvents/bucketCalculatorInputs';
import { calculatorEventSource, referringDomainForSource } from '@/lib/calculatorEvents/source';

/** Log after inputs settle, not on every keystroke. */
export const CALCULATOR_USAGE_LOG_DEBOUNCE_MS = 3000;

/**
 * First-party usage log for the 16 catalog calculators.
 * POSTs a JSON body to /api/calculator-events. Does not touch GTM, GA4, or the URL.
 */
export function useCalculatorUsageLog(
  slug: string | undefined,
  inputs: Record<string, unknown> | undefined,
  active: boolean
) {
  const isEmbed = useIsEmbed();
  const pathname = usePathname() || '';
  const lastLogged = useRef<string | null>(null);

  useEffect(() => {
    if (!active || !slug || !inputs) return;
    if (!(EMBED_CALCULATOR_SLUGS as readonly string[]).includes(slug)) return;

    const source = calculatorEventSource(isEmbed, pathname);
    const bucketed = bucketCalculatorInputs(slug, inputs);
    const fingerprint = JSON.stringify({ slug, source, inputs: bucketed });
    if (fingerprint === lastLogged.current) return;

    const timer = window.setTimeout(() => {
      lastLogged.current = fingerprint;
      const referringDomain =
        source === 'embed' ? referringDomainForSource(source, document.referrer) : null;

      fetch('/api/calculator-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        keepalive: true,
        cache: 'no-store',
        body: JSON.stringify({
          calculator_slug: slug,
          source,
          referring_domain: referringDomain,
          inputs: bucketed,
        }),
      }).catch(() => {
        if (lastLogged.current === fingerprint) lastLogged.current = null;
      });
    }, CALCULATOR_USAGE_LOG_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [active, slug, inputs, isEmbed, pathname]);
}
