'use client';

import { Box, Snackbar } from '@mui/material';
import Link from 'next/link';
import { useState, type MouseEvent } from 'react';
import { FlyerLivePage } from '@/components/lo/flyer/FlyerLivePage';
import type { PublicLoProfile } from '@/lib/lo/display';
import { SAMPLE_FLYER, SAMPLE_FLYER_PICKS, SAMPLE_FLYER_PRICE, SAMPLE_FLYER_PRINT_PATH, SAMPLE_FLYER_URL, sampleLinkNote } from '@/lib/lo/sampleFlyer';

const bannerLink = { color: '#fff', fontWeight: 700, textUnderlineOffset: '3px', whiteSpace: 'nowrap' } as const;

/**
 * The live flyer page with made-up people. Contact links are stopped here, so
 * no visitor can call, email or look up someone who does not exist. Popups
 * render in portals, and React still bubbles their clicks to this wrapper.
 */
export function SampleFlyer({ profile }: { profile: PublicLoProfile }) {
  const [note, setNote] = useState<string | null>(null);

  function stopContactLinks(event: MouseEvent<HTMLDivElement>) {
    // A Call or Email button that opened its popup already handled the click.
    if (event.defaultPrevented) return;
    const link = (event.target as Element).closest?.('a[href]');
    const next = link ? sampleLinkNote(link.getAttribute('href') ?? '') : null;
    if (!next) return;
    event.preventDefault();
    setNote(next);
  }

  return (
    <div onClick={stopContactLinks}>
      <Box
        component="aside"
        aria-label="About this sample"
        className="flyer-screen"
        sx={{
          bgcolor: '#0B0D12',
          color: '#fff',
          fontSize: 14,
          lineHeight: 1.45,
          px: 2,
          py: 1.25,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: 2.5,
          rowGap: 0.75,
        }}
      >
        <span>
          <b>Sample flyer.</b> The home, loan officer and agent are made up. Try every button: nothing is sent.
        </span>
        <Box component="span" sx={{ display: 'flex', gap: 2.5 }}>
          <Box component={Link} href={SAMPLE_FLYER_PRINT_PATH} sx={bannerLink}>
            See the printed flyer
          </Box>
          <Box component={Link} href="/for-loan-officers" sx={bannerLink}>
            Make your own
          </Box>
        </Box>
      </Box>
      <FlyerLivePage
        flyer={SAMPLE_FLYER}
        price={SAMPLE_FLYER_PRICE}
        profile={profile}
        picks={SAMPLE_FLYER_PICKS}
        slug=""
        pageId=""
        sampleUrl={SAMPLE_FLYER_URL}
      />
      <Snackbar
        // A new note restarts the timer.
        key={note}
        open={note !== null}
        message={note}
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') setNote(null);
        }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        // Above the popups, whose own links are stopped too.
        sx={{ zIndex: 1500 }}
      />
    </div>
  );
}
