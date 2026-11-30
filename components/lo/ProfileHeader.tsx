'use client';

import { useState } from 'react';
import { Box, Container, Stack, Typography } from '@mui/material';
import { brandTint } from '@/lib/theme/contrast';
import type { PublicLoProfile } from '@/lib/lo/publicProfile';
import { ContactActions } from './ContactActions';
import { CredentialChip } from './CredentialChip';

function ProfilePhoto({ profile, fill }: { profile: PublicLoProfile; fill: string }) {
  const [failed, setFailed] = useState(false);
  const size = { xs: 76, sm: 96 };

  if (!profile.photoUrl || failed) {
    return (
      <Box
        aria-hidden="true"
        sx={{
          width: size,
          height: size,
          borderRadius: '50%',
          bgcolor: fill,
          color: 'primary.onWhite',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: { xs: 24, sm: 28 },
          flexShrink: 0,
        }}
      >
        {profile.initials}
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={profile.photoUrl}
      alt=""
      onError={() => setFailed(true)}
      sx={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        bgcolor: fill,
        flexShrink: 0,
      }}
    />
  );
}

export function ProfileHeader({ profile }: { profile: PublicLoProfile }) {
  const wash = brandTint(profile.primaryColor, 0.08);
  const photoFill = brandTint(profile.primaryColor, 0.16);

  return (
    <Box
      component="header"
      sx={{
        background: `linear-gradient(180deg, ${wash} 0%, #ffffff 78%)`,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 2, sm: 3 }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
        >
          <ProfilePhoto profile={profile} fill={photoFill} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
              {profile.companyLabel}
            </Typography>
            <Typography
              component="h1"
              variant="h1"
              sx={{ fontSize: { xs: 32, sm: 40, md: 48 }, mt: 0.5, lineHeight: 1.15 }}
            >
              {profile.fullName}
            </Typography>
            {profile.tagline && (
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1, maxWidth: 640 }}>
                {profile.tagline}
              </Typography>
            )}
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
              <CredentialChip
                href={profile.nmlsUrl}
                ariaLabel={`NMLS ID ${profile.individualNmlsId} on NMLS Consumer Access`}
              >
                {`NMLS ID ${profile.individualNmlsId}`}
              </CredentialChip>
              <CredentialChip>{`Company NMLS ${profile.companyNmlsId}`}</CredentialChip>
              {profile.licensedStatesLabel && <CredentialChip>{profile.licensedStatesLabel}</CredentialChip>}
            </Stack>
            <ContactActions profile={profile} />
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
