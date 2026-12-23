import type { Metadata } from 'next';
import { SampleFlyer } from '@/components/lo/flyer/SampleFlyer';
import { sampleFlyerProfile } from '@/lib/lo/sampleFlyer';

export const metadata: Metadata = {
  title: 'Sample property flyer',
  description: 'Try a co-branded property flyer: call and email popups, the payment breakdown and the printed version. Everyone on it is made up.',
};

export default function SampleFlyerPage() {
  return <SampleFlyer profile={sampleFlyerProfile()} />;
}
