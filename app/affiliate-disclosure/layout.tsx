import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Affiliate Disclosure | Dett.io',
  description:
    'Affiliate disclosure for Dett.io. Some pages include labeled paid links, and Knowe LLC may earn a commission if you sign up or buy.',
  alternates: {
    canonical: 'https://dett.io/affiliate-disclosure',
  },
  openGraph: {
    title: 'Affiliate Disclosure | Dett.io',
    description:
      'Affiliate disclosure for Dett.io. Some pages include labeled paid links, and Knowe LLC may earn a commission if you sign up or buy.',
    url: 'https://dett.io/affiliate-disclosure',
    siteName: 'Dett',
    type: 'website',
  },
};

export default function AffiliateDisclosureLayout({ children }: { children: React.ReactNode }) {
  return children;
}
