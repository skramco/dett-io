'use client';

import { createContext, useContext, type ReactNode } from 'react';

const LoPageContext = createContext(false);

export function LoPageProvider({ children }: { children: ReactNode }) {
  return <LoPageContext.Provider value={true}>{children}</LoPageContext.Provider>;
}

export function useIsLoPage(): boolean {
  return useContext(LoPageContext);
}

/** Embed wins so an embed widget never picks up the loan officer page shell. */
export function calculatorChromeMode(isEmbed: boolean, isLoPage: boolean): 'embed' | 'lo' | 'site' {
  if (isEmbed) return 'embed';
  if (isLoPage) return 'lo';
  return 'site';
}
