'use client';

export function PrintButton({ label = 'Print or save as PDF' }: { label?: string }) {
  return (
    <button type="button" className="flyer-print-button" onClick={() => window.print()}>
      {label}
    </button>
  );
}
