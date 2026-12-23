import type { Metadata } from 'next';
import { inter } from '@/lib/fonts/inter';

// Not a real listing, so search engines stay out.
export const metadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

// Popups portal to <body>, outside the Inter wrapper. See app/lo/[slug]/layout.tsx.
const bodyFont = `html body{font-family:${inter.style.fontFamily};}`;

export default function SampleFlyerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={inter.className}>
      <style>{bodyFont}</style>
      {children}
    </div>
  );
}
