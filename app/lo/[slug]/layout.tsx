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

// The LO theme uses `font: 'inherit'`, so MUI's CssBaseline sets body to inherit the browser default
// (a serif). Popups that portal to <body> (the phone's More calculators sheet, dialogs, menus) sit
// outside the Inter wrapper below, so Inter goes on <body> too.
const bodyFont = `html body{font-family:${inter.style.fontFamily};}`;

export default function LoanOfficerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={inter.className}>
      <style>{bodyFont}</style>
      {children}
    </div>
  );
}
