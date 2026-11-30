'use client';

import { Typography } from '@mui/material';
import { illustrationLabelText } from '@/lib/lo/compliance';
import type { PublicLoProfile } from '@/lib/lo/display';
import { AFFORDABILITY_CALCULATOR_SLUG } from '@/lib/lo/profile';
import { useWidgetOwnsIllustrationLabel } from '@/lib/lo/pageContext';
import { useMarketRates } from '@/lib/hooks/useLiveRateDefaults';
import { rateKeysForCalculator, servedRateAttribution } from '@/lib/rates/servedRateLabel';

/**
 * Section 3 illustration label. Body size, visible without a click.
 * Source and week come from the rate this calculator is actually serving.
 */
export function LoIllustrationLabel({
  profile,
  calculatorSlug,
}: {
  profile: PublicLoProfile;
  calculatorSlug: string | null;
}) {
  const rates = useMarketRates();
  const rateKeys = calculatorSlug ? rateKeysForCalculator(calculatorSlug) : null;
  const companyName = profile.companyLine.trim() ? profile.companyLine : 'this page';
  const text = illustrationLabelText({
    loName: profile.fullName,
    companyName,
    attribution: servedRateAttribution({ rates, rateKeys }),
  });

  return (
    <Typography variant="body1" component="p" data-lo-illustration-label="" sx={{ mb: 2, lineHeight: 1.6 }}>
      {text}
    </Typography>
  );
}

/** Page-shell slot above the calculator area. A mounted widget renders its own label instead. */
export function LoShellIllustrationLabel({ profile }: { profile: PublicLoProfile }) {
  const widgetOwnsLabel = useWidgetOwnsIllustrationLabel();
  if (widgetOwnsLabel) return null;
  return <LoIllustrationLabel profile={profile} calculatorSlug={AFFORDABILITY_CALCULATOR_SLUG} />;
}
