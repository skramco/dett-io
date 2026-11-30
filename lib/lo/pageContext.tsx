'use client';

import { createContext, useContext, type ReactNode } from 'react';

const LoPageContext = createContext(false);

export function LoPageProvider({ children }: { children: ReactNode }) {
  return <LoPageContext.Provider value={true}>{children}</LoPageContext.Provider>;
}

export function useIsLoPage(): boolean {
  return useContext(LoPageContext);
}
