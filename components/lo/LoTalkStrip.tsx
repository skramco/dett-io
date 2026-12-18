'use client';

import { useId } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { ApplyNotice } from '@/components/lo/ApplyNotice';
import { loCallTarget, useCallPopup } from '@/components/lo/CallPopup';
import { sendLoEvent } from '@/components/lo/LoPageBeacon';
import type { PublicLoProfile } from '@/lib/lo/display';
import { useLoPageSlug } from '@/lib/lo/pageContext';

export function LoTalkStrip({ profile }: { profile: PublicLoProfile }) {
  const slug = useLoPageSlug();
  const noteId = useId();
  const callPopup = useCallPopup();
  const call = loCallTarget(profile, slug);
  const apply = profile.apply;
  const track = (kind: 'apply_click' | 'call_click' | 'email_click') => () => {
    if (slug) sendLoEvent({ slug, kind });
  };
  return (
    <Box
      sx={{
        mt: 2.5,
        display: 'flex',
        alignItems: { xs: 'stretch', sm: 'center' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 2,
        bgcolor: '#fff',
        border: '1px solid',
        borderColor: 'divider',
        borderLeft: '4px solid',
        borderLeftColor: 'primary.main',
        borderRadius: '10px',
        px: 2.5,
        py: 2,
      }}
    >
      <Typography sx={{ m: 0, fontSize: 14, color: 'text.primary' }}>
        <b>Want to talk through your numbers?</b>
      </Typography>
      {apply ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: { xs: 'stretch', sm: 'flex-end' }, maxWidth: { sm: 360 } }}>
          <Button
            variant="contained"
            color="primary"
            href={apply.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-describedby={noteId}
            onClick={track('apply_click')}
            sx={{ height: 46, borderRadius: '6px', flex: 'none' }}
          >
            {apply.label}
          </Button>
          <ApplyNotice apply={apply} id={noteId} align="left" />
        </Box>
      ) : (
        <Box sx={{ display: 'flex', gap: 1.25, flex: 'none' }}>
          {profile.phoneHref ? (
            <Button variant="outlined" color="primary" href={profile.phoneHref} onClick={call ? callPopup.onCall(call, track('call_click')) : track('call_click')} sx={{ height: 46, borderRadius: '6px' }}>
              Call
            </Button>
          ) : null}
          {profile.emailHref ? (
            <Button variant="outlined" color="primary" href={profile.emailHref} onClick={track('email_click')} sx={{ height: 46, borderRadius: '6px' }}>
              Email
            </Button>
          ) : null}
        </Box>
      )}
      {call ? callPopup.dialog : null}
    </Box>
  );
}
