import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Box, Typography } from '@mui/material';
import { Footer } from '@/components/mui/Footer';
import { Header } from '@/components/mui/Header';
import { RealtorSignInForm } from '@/components/realtor/RealtorSignInForm';
import { inter } from '@/lib/fonts/inter';
import { getRealtorSessionEmail } from '@/lib/realtor/authServer';
import { SAMPLE_FLYER_PATH } from '@/lib/lo/sampleFlyer';
import { REALTOR_FREE_LINE, REALTOR_HOW_MATCHED_LINE, REALTOR_NOT_FOR_REFERRALS_LINE, REALTOR_PRIVACY_LINE } from '@/lib/realtor/copy';

export const dynamic = 'force-dynamic';

const TITLE = 'Listing insights for Realtors | Dett.io';
const DESCRIPTION =
  'Free for listing agents: see which loan officers are promoting your listings on Dett flyers, and how many views each flyer gets.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: 'https://dett.io/realtors' },
  robots: { index: true, follow: true },
  openGraph: { title: TITLE, description: DESCRIPTION, url: 'https://dett.io/realtors', siteName: 'Dett', type: 'website' },
};

const POINTS = [
  ['Every flyer for your listings', 'Loan officers make co-branded Dett flyers for homes they want buyers to see. Find every one that shows your listing.'],
  ['Who is promoting them', 'See each loan officer, their company and NMLS ID, and which of your listings they promote.'],
  ['How many people look', 'View counts per flyer, including scans of the QR code on printed flyers, for all time and the last 30 days.'],
] as const;

export default async function RealtorsPage() {
  if (await getRealtorSessionEmail()) redirect('/realtors/listings');
  return (
    <div className={inter.className}>
      <Header />
      <Box component="main" sx={{ bgcolor: '#F6F7F9', color: '#0B0D12', py: { xs: 4, md: 8 } }}>
        <Box sx={{ maxWidth: 1040, mx: 'auto', px: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' }, gap: { xs: 3, md: 6 } }}>
          <Box>
            <Typography sx={{ color: '#1460B7', fontWeight: 700, fontSize: 14, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              For listing agents
            </Typography>
            <Typography component="h1" sx={{ fontSize: { xs: 32, md: 44 }, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1, mt: 1 }}>
              See who is promoting your listings
            </Typography>
            <Typography sx={{ color: '#5A616C', fontSize: 18, mt: 2 }}>{REALTOR_FREE_LINE} Sign in with your email to see the loan officers sharing your listings on Dett and how many views their flyers get.</Typography>
            <Box component="ul" sx={{ listStyle: 'none', p: 0, mt: 3, display: 'grid', gap: 2 }}>
              {POINTS.map(([title, body]) => (
                <Box component="li" key={title}>
                  <Box sx={{ fontWeight: 700 }}>{title}</Box>
                  <Box sx={{ color: '#5A616C', fontSize: 15 }}>{body}</Box>
                </Box>
              ))}
            </Box>
            <Link href={SAMPLE_FLYER_PATH} style={{ display: 'inline-block', marginTop: 24, color: '#1460B7', fontWeight: 700, textUnderlineOffset: '3px' }}>
              See a sample flyer
            </Link>
          </Box>
          <Box>
            <RealtorSignInForm />
            <Typography sx={{ color: '#5A616C', fontSize: 13.5 }}>{REALTOR_HOW_MATCHED_LINE}</Typography>
            <Typography sx={{ color: '#5A616C', fontSize: 12.5, mt: 2 }}>{REALTOR_PRIVACY_LINE}</Typography>
            <Typography sx={{ color: '#5A616C', fontSize: 12.5, mt: 1 }}>{REALTOR_NOT_FOR_REFERRALS_LINE}</Typography>
          </Box>
        </Box>
      </Box>
      <Footer />
    </div>
  );
}
