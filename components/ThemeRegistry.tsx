'use client';

import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { useServerInsertedHTML } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ScenarioProvider } from '@/lib/scenario';
import { createDettTheme } from '@/lib/theme/createDettTheme';

const theme = createDettTheme();

function createEmotionCache() {
  const cache = createCache({ key: 'css' });
  cache.compat = true;
  const prevInsert = cache.insert;
  let inserted: string[] = [];
  cache.insert = (...args) => {
    const serialized = args[1];
    if (cache.inserted[serialized.name] === undefined) {
      inserted.push(serialized.name);
    }
    return prevInsert(...args);
  };
  return {
    cache,
    flush: () => {
      const names = inserted;
      inserted = [];
      return names;
    },
  };
}

export function ThemeRegistry({ children }: { children: ReactNode }) {
  const [{ cache, flush }] = useState(createEmotionCache);

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) return null;
    let styles = '';
    for (const name of names) {
      const rule = cache.inserted[name];
      if (typeof rule === 'string') styles += rule;
    }
    return (
      <style
        data-emotion={`${cache.key} ${names.join(' ')}`}
        dangerouslySetInnerHTML={{ __html: styles }}
      />
    );
  });

  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <ScenarioProvider>{children}</ScenarioProvider>
      </ThemeProvider>
    </CacheProvider>
  );
}
