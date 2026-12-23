import { inter } from '@/lib/fonts/inter';
import type { ReactNode } from 'react';
import { AdminActingBanner } from '@/components/admin/AdminActingBanner';
import { LoAccountNav, type LoNavSection } from '@/components/lo/nav/LoAccountNav';

export function LoFlowFrame({ children, nav }: { children: ReactNode; nav?: LoNavSection }) {
  return (
    <div className={inter.className} style={{ background: '#F6F7F9', color: '#0B0D12', minHeight: '100vh' }}>
      <AdminActingBanner />
      {nav ? <LoAccountNav active={nav} /> : null}
      {children}
    </div>
  );
}
