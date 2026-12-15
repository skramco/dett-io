import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mortgage Glossary: Plain-English Definitions | Dett',
  description:
    'Plain-English definitions of the mortgage terms you will see when buying or refinancing a home: APR, PMI, escrow, points, DTI, and more.',
  alternates: {
    canonical: 'https://dett.io/learn',
  },
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return children;
}
