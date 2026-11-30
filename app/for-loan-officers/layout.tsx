import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';

const TITLE = 'For Loan Officers | Dett.io';
const DESCRIPTION =
  'A co-branded page of free, affordability-first mortgage calculators at dett.io/lo/your-name. Dett.io is a d/b/a of Knowe LLC and is not a lender.';
const CANONICAL = 'https://dett.io/for-loan-officers';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: CANONICAL,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: CANONICAL,
    siteName: 'Dett',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function ForLoanOfficersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: TITLE,
          description: DESCRIPTION,
          url: CANONICAL,
          isPartOf: {
            '@type': 'WebSite',
            name: 'Dett.io',
            url: 'https://dett.io',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Knowe LLC',
            url: 'https://knowe.one',
          },
        }}
      />
      {children}
    </>
  );
}
