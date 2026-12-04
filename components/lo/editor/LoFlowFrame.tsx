import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { AdminActingBanner } from '@/components/admin/AdminActingBanner';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

export function LoFlowFrame({ children }: { children: ReactNode }) {
  return (
    <div className={inter.className} style={{ background: '#F6F7F9', color: '#0B0D12', minHeight: '100vh' }}>
      <AdminActingBanner />
      {children}
    </div>
  );
}
