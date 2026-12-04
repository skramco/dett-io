'use client';

import { Email, OpenInNew, Phone } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import { sendLoEvent } from '@/components/lo/LoPageBeacon';
import { DEFAULT_PREAPPROVAL_LABEL } from '@/lib/lo/preapprovalLabel';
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
  preapprovalUrl,
  preapprovalLabel = DEFAULT_PREAPPROVAL_LABEL,
  companyLegalName,
}: {
  phoneHref: string | null;
  emailHref: string | null;
  preapprovalUrl: string | null;
  preapprovalLabel?: string;
  companyLegalName: string;
}) {
  const slug = useLoPageSlug();
  if (!phoneHref && !emailHref && !preapprovalUrl) return null;
  const track = (kind: 'apply_click' | 'call_click' | 'email_click') => () => {
    if (slug) sendLoEvent({ slug, kind });
  };

  return (
    <Box className="lo-actions" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: { xs: 0, md: 230 } }}>
      {preapprovalUrl ? (
        <Button
          variant="contained"
          color="primary"
          href={preapprovalUrl}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<OpenInNew />}
          aria-describedby="lo-preapproval-note"
          onClick={track('apply_click')}
          sx={{ ...buttonSx, width: '100%' }}
        >
          {preapprovalLabel}
        </Button>
      ) : null}
      {phoneHref || emailHref ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: phoneHref && emailHref ? '1fr 1fr' : '1fr', gap: 1.25 }}>
          {phoneHref ? (
            <Button variant="outlined" color="primary" href={phoneHref} startIcon={<Phone />} onClick={track('call_click')} sx={buttonSx}>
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
      {preapprovalUrl ? (
        <Typography
          id="lo-preapproval-note"
          variant="caption"
          color="text.secondary"
          sx={{ textAlign: 'center', fontSize: 11.5, lineHeight: 1.4 }}
        >
          Opens on {companyLegalName}&apos;s site. Not an approval or a commitment to lend.
        </Typography>
      ) : null}
    </Box>
  );
}
