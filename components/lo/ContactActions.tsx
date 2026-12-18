'use client';

import { Email, OpenInNew, Phone } from '@mui/icons-material';
import { useId } from 'react';
import { Box, Button } from '@mui/material';
import { ApplyNotice } from '@/components/lo/ApplyNotice';
import { loCallTarget, useCallPopup } from '@/components/lo/CallPopup';
import { sendLoEvent } from '@/components/lo/LoPageBeacon';
import type { ApplyButton, PublicLoProfile } from '@/lib/lo/display';
import { useLoPageSlug } from '@/lib/lo/pageContext';

const buttonSx = {
  height: 46,
  borderRadius: '6px',
  fontWeight: 600,
  fontSize: 15,
  px: 2.25,
} as const;

export function ContactActions({
  phoneHref,
  emailHref,
  apply,
  callFor = null,
}: {
  phoneHref: string | null;
  /** The LO whose desktop Call popup the Call button opens. Phones still dial phoneHref directly. */
  callFor?: PublicLoProfile | null;
  emailHref: string | null;
  /** Apply button with its notice. Null hides it. */
  apply: ApplyButton | null;
}) {
  const slug = useLoPageSlug();
  const noteId = useId();
  const callPopup = useCallPopup();
  const call = callFor ? loCallTarget(callFor, slug) : null;
  if (!phoneHref && !emailHref && !apply) return null;
  const track = (kind: 'apply_click' | 'call_click' | 'email_click') => () => {
    if (slug) sendLoEvent({ slug, kind });
  };

  return (
    <Box className="lo-actions" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: { xs: 0, md: 230 } }}>
      {apply ? (
        <Button
          variant="contained"
          color="primary"
          href={apply.url}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<OpenInNew />}
          aria-describedby={noteId}
          onClick={track('apply_click')}
          sx={{ ...buttonSx, width: '100%' }}
        >
          {apply.label}
        </Button>
      ) : null}
      {phoneHref || emailHref ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: phoneHref && emailHref ? '1fr 1fr' : '1fr', gap: 1.25 }}>
          {phoneHref ? (
            <Button variant="outlined" color="primary" href={phoneHref} startIcon={<Phone />} onClick={call ? callPopup.onCall(call, track('call_click')) : track('call_click')} sx={buttonSx}>
              Call
            </Button>
          ) : null}
          {emailHref ? (
            <Button variant="outlined" color="primary" href={emailHref} startIcon={<Email />} onClick={track('email_click')} sx={buttonSx}>
              Email
            </Button>
          ) : null}
        </Box>
      ) : null}
      {apply ? <ApplyNotice apply={apply} id={noteId} /> : null}
      {call ? callPopup.dialog : null}
    </Box>
  );
}
