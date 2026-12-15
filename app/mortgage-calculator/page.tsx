import type { Metadata } from 'next';
import { locations, locationLabel } from '@/lib/locations/locationData';
import { medianMonthlyPayment } from '@/lib/locations/stateMortgageMath';
import { DEFAULT_RATES } from '@/lib/rates/defaultRates';
import { StateMortgageIndexContent } from '@/components/mui/StateMortgageIndexContent';

const title = 'Mortgage Calculator by State (2026): Monthly Payments in All 50 States | Dett';
const description =
  'Compare the monthly mortgage payment on a median-priced home in every state and D.C., with local property taxes and insurance included. Pick your state for a free state mortgage calculator.';

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    'mortgage calculator by state',
    'state mortgage calculator',
    'average mortgage payment by state',
    'mortgage payment by state',
    'property tax by state mortgage',
  ],
  alternates: { canonical: 'https://dett.io/mortgage-calculator' },
  openGraph: {
    title,
    description,
    url: 'https://dett.io/mortgage-calculator',
    siteName: 'Dett.io',
    type: 'website',
  },
};

export default function MortgageCalculatorByStatePage() {
  const rows = locations
    .map((loc) => ({
      slug: loc.slug,
      label: locationLabel(loc),
      region: loc.region,
      median: loc.medianHomePrice,
      taxRate: loc.propertyTaxRate,
      payment: medianMonthlyPayment(loc),
    }))
    .sort((a, b) => b.payment - a.payment);

  return <StateMortgageIndexContent rows={rows} interestRate={DEFAULT_RATES.thirtyYearFixed} />;
}
