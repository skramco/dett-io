import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dett.io Calculator Embed',
  robots: 'noindex, nofollow',
};

export default function EmbedWidgetLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Hug the calculator. A viewport-sized html/body makes auto-resize
          unable to shrink, which leaves a blank band under the footer. */}
      <style>{`
        html, body {
          height: auto !important;
          min-height: 0 !important;
          margin: 0;
        }
      `}</style>
      {children}
    </>
  );
}
