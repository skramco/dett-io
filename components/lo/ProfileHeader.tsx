'use client';

import { Avatar, Box, Typography } from '@mui/material';
import { ContactActions } from '@/components/lo/ContactActions';
import { CredentialChip } from '@/components/lo/CredentialChip';
import type { PublicLoProfile } from '@/lib/lo/display';

function HouseTile() {
  return (
    <Box
      aria-hidden
      sx={{
        width: { xs: 20, sm: 26 },
        height: { xs: 20, sm: 26 },
        borderRadius: '6px',
        bgcolor: 'brand.color',
        color: 'brand.on',
        display: 'grid',
        placeItems: 'center',
        flex: 'none',
      }}
    >
      <Box component="svg" viewBox="0 0 24 24" width="62%" height="62%">
        <path d="M3 11 12 4l9 7v9H3z" fill="currentColor" />
        <path d="M9 20v-6h6v6" fill="none" />
      </Box>
    </Box>
  );
}

function BrandMark({ logoUrl }: { logoUrl: string | null }) {
  if (!logoUrl) return <HouseTile />;
  return (
    <Box
      component="img"
      src={logoUrl}
      alt=""
      sx={{
        width: { xs: 20, sm: 26 },
        height: { xs: 20, sm: 26 },
        borderRadius: '6px',
        objectFit: 'cover',
        flex: 'none',
        bgcolor: '#fff',
      }}
    />
  );
}

export function ProfileHeader({ profile }: { profile: PublicLoProfile }) {
  const states = profile.licensedStates.join(', ');
  const temporary = profile.temporaryAuthorityStates.join(', ');
  const role = profile.tagline ? `${profile.title} · ${profile.tagline}` : profile.title;
  const showMark = Boolean(profile.companyLine || profile.logoUrl);

  return (
    <Box
      component="header"
      sx={(theme) => ({
        background: `linear-gradient(180deg, ${theme.palette.brand.tint} 0%, #fff 100%)`,
        borderBottom: '1px solid',
        borderColor: 'divider',
      })}
    >
      <Box
        sx={{
          maxWidth: 1160,
          mx: 'auto',
          px: { xs: 2, md: 3 },
          py: 4,
          display: 'grid',
          gridTemplateColumns: 'auto 1fr auto',
          gridTemplateAreas: '"photo who actions" "photo creds actions"',
          columnGap: '28px',
          rowGap: 1.5,
          alignItems: 'center',
          '@media (max-width:900px)': {
            gridTemplateColumns: 'auto 1fr',
            gridTemplateAreas: '"photo who" "creds creds" "actions actions"',
            rowGap: 2,
          },
          '@media (max-width:599.95px)': {
            gridTemplateColumns: '76px 1fr',
            columnGap: '14px',
            py: '20px',
            alignItems: 'start',
          },
        }}
      >
        <Avatar
          src={profile.photoUrl ?? undefined}
          alt=""
          sx={(theme) => ({
            gridArea: 'photo',
            width: 120,
            height: 120,
            border: '4px solid #fff',
            boxShadow: '0 8px 24px rgba(11,13,18,.08)',
            bgcolor: theme.palette.brand.tint2,
            color: theme.palette.brand.text,
            fontWeight: 700,
            fontSize: 32,
            '@media (max-width:599.95px)': {
              width: 76,
              height: 76,
              borderWidth: 3,
              fontSize: 22,
            },
          })}
        >
          {profile.initials}
        </Avatar>

        <Box sx={{ gridArea: 'who', minWidth: 0 }}>
          {showMark ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
              <BrandMark logoUrl={profile.logoUrl} />
              {profile.companyLine ? (
                <Typography sx={{ fontWeight: 700, fontSize: { xs: 12.5, sm: 14 }, color: 'text.primary' }}>
                  {profile.companyLine}
                </Typography>
              ) : null}
            </Box>
          ) : null}
          <Typography
            variant="h1"
            component="h1"
            sx={{
              fontSize: { xs: 24, sm: 34 },
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              fontWeight: 800,
              m: 0,
            }}
          >
            {profile.fullName}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5, mb: 0, fontSize: { xs: 13.5, sm: 15 } }}>
            {role}
          </Typography>
        </Box>

        <Box className="lo-creds" sx={{ gridArea: 'creds', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {profile.nmlsId ? <CredentialChip label="NMLS ID" value={profile.nmlsId} href={profile.nmlsUrl} /> : null}
          {profile.companyNmlsId ? <CredentialChip label="Company NMLS" value={profile.companyNmlsId} /> : null}
          {states ? <CredentialChip label="Licensed in" value={states} /> : null}
          {temporary ? <CredentialChip label="Temporary authority in" value={temporary} /> : null}
        </Box>

        <Box
          sx={{
            gridArea: 'actions',
            justifySelf: 'end',
            width: '100%',
            maxWidth: 280,
            '@media (max-width:900px)': { maxWidth: 'none', justifySelf: 'stretch' },
          }}
        >
          <ContactActions
            phoneHref={profile.phoneHref}
            emailHref={profile.emailHref}
            preapprovalUrl={profile.preapprovalUrl}
            preapprovalLabel={profile.preapprovalLabel}
            companyLegalName={profile.companyLegalName}
          />
        </Box>
      </Box>
    </Box>
  );
}
