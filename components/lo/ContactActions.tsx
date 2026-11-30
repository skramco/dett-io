'use client';

import { Button, Stack, Typography } from '@mui/material';
import type { PublicLoProfile } from '@/lib/lo/publicProfile';

export function ContactActions({ profile }: { profile: PublicLoProfile }) {
  return (
    <Stack spacing={1.25} sx={{ mt: 2.5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
        {profile.preapprovalUrl && (
          <Button
            component="a"
            href={profile.preapprovalUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="contained"
            color="primary"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Get pre-approved
          </Button>
        )}
        <Button
          component="a"
          href={profile.telHref}
          variant="outlined"
          color="primary"
          aria-label={`Call ${profile.phone}`}
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          Call
        </Button>
        {profile.mailtoHref && (
          <Button
            component="a"
          href={profile.mailtoHref}
          variant="outlined"
          color="primary"
            aria-label={`Email ${profile.email}`}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Email
          </Button>
        )}
      </Stack>
      {profile.preapprovalUrl && (
        <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 520, display: 'block' }}>
          Opens an application on the company&apos;s site. Applying is not an approval or a commitment to lend.
        </Typography>
      )}
    </Stack>
  );
}
