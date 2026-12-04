'use client';

import { Box, Button, ThemeProvider, Typography } from '@mui/material';
import { CssBaseline } from '@mui/material';
import { useMemo, type ReactNode } from 'react';
import { IosShare } from '@mui/icons-material';
import { DraftPreviewBanner } from '@/components/lo/DraftPreviewBanner';
import { LoCalculatorWorkspace } from '@/components/lo/LoCalculatorWorkspace';
import { LoChrome } from '@/components/lo/LoChrome';
import { LoComplianceFooter } from '@/components/lo/LoComplianceFooter';
import { sendLoEvent } from '@/components/lo/LoPageBeacon';
import { LoShellIllustrationLabel } from '@/components/lo/LoIllustrationLabel';
import { LoTalkStrip } from '@/components/lo/LoTalkStrip';
import { ProfileHeader } from '@/components/lo/ProfileHeader';
import { ShareSheet } from '@/components/lo/ShareSheet';
import type { PublicLoProfile } from '@/lib/lo/display';
import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { LoPageProvider, useOpenLoShare } from '@/lib/lo/pageContext';
import type { ShareInputs } from '@/lib/lo/share';
import { createDettTheme } from '@/lib/theme/createDettTheme';

const PAGE_BG = '#F6F7F9';

function SaveResultsButton() {
  const openShare = useOpenLoShare();
  if (!openShare) return null;
  return (
    <Button
      variant="outlined"
      color="primary"
      onClick={openShare}
      startIcon={<IosShare />}
      sx={{
        height: 46,
        borderRadius: '6px',
        flex: 'none',
        display: { xs: 'none', sm: 'inline-flex' },
      }}
    >
      Save / share my results
    </Button>
  );
}

export function LoPageView({
  profile,
  picks,
  slug,
  preview = false,
  shared = null,
  editorHint = false,
  hero = null,
  track = false,
}: {
  profile: PublicLoProfile;
  picks: readonly LoPickInput[];
  slug: string;
  preview?: boolean;
  shared?: { calculatorSlug: string; inputs: ShareInputs } | null;
  /** Loan officer editor preview only. Visitors on /lo/[slug] leave this off. */
  editorHint?: boolean;
  /** Shown between the profile header and the calculators, e.g. a property flyer. */
  hero?: ReactNode;
  /** Public visits only: counts calculators a visitor opens. */
  track?: boolean;
}) {
  const theme = useMemo(
    () =>
      createDettTheme({
        primary: profile.primaryColor,
        background: PAGE_BG,
        font: 'inherit',
        radius: 6,
      }),
    [profile.primaryColor],
  );

  return (
    <LoPageProvider profile={profile} slug={slug} sharedInputs={shared?.inputs ?? null}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: PAGE_BG, color: 'text.primary', pb: { xs: '84px', sm: 0 } }}>
          {preview ? <DraftPreviewBanner /> : null}
          <LoChrome slug={slug} />
          <ProfileHeader profile={profile} />
          {hero}

          <Box component="main" sx={{ flex: 1 }}>
            <Box sx={{ maxWidth: 1160, mx: 'auto', px: { xs: 2, md: 3 }, pt: { xs: '22px', md: '36px' }, pb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, mb: 2 }}>
                <Box>
                  <Typography component="h2" sx={{ m: 0, fontSize: { xs: 20, md: 24 }, fontWeight: 700, letterSpacing: '-0.01em' }}>
                    Plan your numbers
                  </Typography>
                  <Typography color="text.secondary" sx={{ mt: 0.5, mb: 0 }}>
                    Start with what feels comfortable each month, then see what that means for price and payment.
                  </Typography>
                </Box>
                <SaveResultsButton />
              </Box>
              <LoShellIllustrationLabel profile={profile} />
              <LoCalculatorWorkspace
                picks={picks}
                initialSlug={shared?.calculatorSlug ?? null}
                editorHint={editorHint}
                onOpen={track ? (calculator) => sendLoEvent({ slug, kind: 'calculator_open', calculator }) : undefined}
              />
              <LoTalkStrip profile={profile} />
            </Box>
          </Box>

          <LoComplianceFooter profile={profile} />
          {profile.canShare ? <ShareSheet /> : null}
        </Box>
      </ThemeProvider>
    </LoPageProvider>
  );
}
