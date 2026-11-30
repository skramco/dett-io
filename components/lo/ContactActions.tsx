'use client';

import { Email, OpenInNew, Phone } from '@mui/icons-material';
import { Button, Stack, Typography } from '@mui/material';

export function ContactActions({
  phoneHref,
  emailHref,
  preapprovalUrl,
  companyLegalName,
}: {
  phoneHref: string | null;
  emailHref: string | null;
  preapprovalUrl: string | null;
  companyLegalName: string;
}) {
  if (!phoneHref && !emailHref && !preapprovalUrl) return null;

  return (
    <Stack spacing={1.25} sx={{ mt: 2.5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} useFlexGap flexWrap="wrap">
        {preapprovalUrl ? (
          <Button
            variant="contained"
            color="primary"
            href={preapprovalUrl}
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<OpenInNew />}
            aria-describedby="lo-preapproval-note"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Get pre-approved
          </Button>
        ) : null}
        {phoneHref ? (
          <Button
            variant="outlined"
            color="primary"
            href={phoneHref}
            startIcon={<Phone />}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Call
          </Button>
        ) : null}
        {emailHref ? (
          <Button
            variant="outlined"
            color="primary"
            href={emailHref}
            startIcon={<Email />}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Email
          </Button>
        ) : null}
      </Stack>
      {preapprovalUrl ? (
        <Typography id="lo-preapproval-note" variant="caption" color="text.secondary" sx={{ maxWidth: 520 }}>
          Opens on {companyLegalName}&apos;s site. Not an approval or a commitment to lend.
        </Typography>
      ) : null}
    </Stack>
  );
}
