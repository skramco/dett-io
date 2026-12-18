import type { Metadata } from 'next';
import { inter } from '@/lib/fonts/inter';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function LoanOfficerLayout({ children }: { children: React.ReactNode }) {
  return <div className={inter.className}>{children}</div>;
}
