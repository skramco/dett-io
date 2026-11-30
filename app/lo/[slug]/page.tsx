import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoPageShell } from '@/components/lo/LoPageShell';
import { getPublishableLoProfile } from '@/lib/lo/loadProfile';

export const dynamic = 'force-dynamic';

const privateRobots: Metadata['robots'] = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublishableLoProfile(slug);
  if (!profile) {
    return {
      title: 'Page not found',
      robots: privateRobots,
    };
  }

  const company = profile.companyDba ?? profile.companyLegalName;
  const description = profile.tagline
    ? `${profile.tagline} Estimates only, not a loan offer.`
    : `Calculators from ${profile.fullName} at ${company}. Estimates only, not a loan offer.`;

  return {
    title: `${profile.fullName} | ${company}`,
    description,
    robots: privateRobots,
  };
}

export default async function LoProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getPublishableLoProfile(slug);
  if (!profile) notFound();
  return <LoPageShell profile={profile} />;
}
