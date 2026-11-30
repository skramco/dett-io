'use client';

import { ThemeProvider } from '@mui/material/styles';
import { useMemo, type ReactNode } from 'react';
import { createDettTheme } from '@/lib/theme/createDettTheme';

/** Loan officer brand colors through the shared createDettTheme path. */
export function LoThemeProvider({ primary, children }: { primary: string; children: ReactNode }) {
  const theme = useMemo(() => createDettTheme({ primary }), [primary]);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
