import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getLocation,
  getAllLocationSlugs,
  getRelatedLocations,
  locationLabel,
} from '@/lib/locations/locationData';
import { formatCurrency } from '@/lib/format';
import { buildStateMortgagePageData } from '@/lib/locations/stateMortgageMath';
import { StateMortgagePageContent } from '@/components/mui/StateMortgagePageContent';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllLocationSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const location = getLocation(slug);
  if (!location) return {};

  const data = buildStateMortgagePageData(location);
  const label = data.label;
  const url = `https://dett.io/mortgage-calculator/${slug}`;
  const title = `${label} Mortgage Calculator (${data.year}): Payment with Taxes & Insurance | Dett`;
  const description = `Free ${label} mortgage calculator with ${label}'s ${location.propertyTaxRate}% property tax and typical insurance built in. A median ${formatCurrency(data.example.homePrice)} home costs about ${formatCurrency(data.example.total)}/month with 20% down at ${data.interestRate}%.`;

  return {
    title,
    description,
    keywords: [
      `${label} mortgage calculator`,
      `${label.toLowerCase()} mortgage calculator`,
      `mortgage calculator ${location.stateAbbr}`,
      `${label} mortgage payment`,
      `${label} property tax mortgage`,
      `how much house can I afford in ${label}`,
    ],
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Dett.io', type: 'website' },
  };
}

export default async function StateMortgageCalculatorPage({ params }: PageProps) {
  const { slug } = await params;
  const location = getLocation(slug);
  if (!location) notFound();

  const data = buildStateMortgagePageData(location);
  const otherLocations = getRelatedLocations(location).map((l) => ({
    slug: l.slug,
    label: locationLabel(l),
  }));

  return <StateMortgagePageContent data={data} otherLocations={otherLocations} />;
}
