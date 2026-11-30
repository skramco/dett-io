'use client';

import { Avatar, Box, Container, Stack, Typography } from '@mui/material';
import { ContactActions } from '@/components/lo/ContactActions';
import { CredentialChip } from '@/components/lo/CredentialChip';
import type { PublicLoProfile } from '@/lib/lo/display';

export function ProfileHeader({ profile }: { profile: PublicLoProfile }) {
  return (
    <Box
      component="header"
      sx={(theme) => ({
        backgroundColor: theme.palette.brand.tint,
        pt: { xs: 3, md: 5 },
        pb: { xs: 3, md: 4 },
      })}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 3 }} alignItems={{ sm: 'center' }}>
          <Avatar
            src={profile.photoUrl ?? undefined}
            alt=""
            sx={(theme) => ({
              width: { xs: 76, sm: 96 },
              height: { xs: 76, sm: 96 },
              bgcolor: theme.palette.brand.tint2,
              color: theme.palette.brand.text,
              fontWeight: 700,
              fontSize: 28,
            })}
          >
            {profile.initials}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            {profile.companyLine ? (
              <Typography variant="subtitle2" color="text.secondary">
                {profile.companyLine}
              </Typography>
            ) : null}
            <Typography
              variant="h1"
              component="h1"
              sx={{ fontSize: { xs: 32, md: 44 }, mt: 0.5, lineHeight: 1.15 }}
            >
              {profile.fullName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Loan officer
            </Typography>
            {profile.tagline ? (
              <Typography variant="body1" sx={{ mt: 1.25, maxWidth: 640 }}>
                {profile.tagline}
              </Typography>
            ) : null}
          </Box>
        </Stack>

        <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} sx={{ mt: 2.5 }}>
          {profile.nmlsId ? <CredentialChip label={`NMLS ID ${profile.nmlsId}`} href={profile.nmlsUrl} /> : null}
          {profile.companyNmlsId ? <CredentialChip label={`Company NMLS ${profile.companyNmlsId}`} /> : null}
          {profile.licensedStates.map((state) => (
            <CredentialChip key={state} label={`Licensed ${state}`} />
          ))}
        </Stack>

        <ContactActions
          phoneHref={profile.phoneHref}
          emailHref={profile.emailHref}
          preapprovalUrl={profile.preapprovalUrl}
          companyLegalName={profile.companyLegalName}
        />
      </Container>
    </Box>
  );
}
