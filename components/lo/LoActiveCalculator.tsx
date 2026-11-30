'use client';

import { Box } from '@mui/material';
import { useEffect, useState, type ComponentType } from 'react';
import { calculatorPageImports } from '@/components/mui/calculatorPageImports';

/**
 * Mounts one catalog page at a time. The previous page unmounts as soon as
 * the slug changes, so its StickyResultBar leaves with it and the newly
 * selected calculator brings its own bar.
 */
export function LoActiveCalculator({ slug }: { slug: string }) {
  const [Calculator, setCalculator] = useState<ComponentType | null>(null);
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);

  useEffect(() => {
    const loader = calculatorPageImports[slug];
    if (!loader) return;
    let cancelled = false;
    loader().then((mod) => {
      if (cancelled) return;
      setCalculator(() => mod.default);
      setLoadedSlug(slug);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!Calculator || loadedSlug !== slug) {
    return (
      <Box role="status" sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
        Loading calculator...
      </Box>
    );
  }

  return <Calculator />;
}
