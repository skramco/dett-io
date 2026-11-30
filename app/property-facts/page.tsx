import type { Metadata } from 'next';
import { PropertyFactsReview } from '@/components/property/PropertyFactsReview';
import { getPropertyFacts } from '@/lib/rentcast/getPropertyFacts';
import type { PropertyFacts } from '@/lib/rentcast/facts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Property facts | Dett.io',
  robots: { index: false, follow: false },
};

function addressFromParams(value: string | string[] | undefined): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value[0] ?? '';
  return '';
}

/**
 * Minimal review page for the RentCast facts row. The property-page product
 * (listing entry, photos, co-brand, leads, billing) is intentionally not here.
 */
export default async function PropertyFactsPage({
  searchParams,
}: {
  searchParams: Promise<{ address?: string | string[] }>;
}) {
  const params = await searchParams;
  const address = addressFromParams(params.address);
  let facts: PropertyFacts | null = null;
  if (address.trim()) {
    try {
      facts = (await getPropertyFacts(address)).facts;
    } catch {
      facts = null;
    }
  }

  return <PropertyFactsReview address={address} facts={facts} />;
}
