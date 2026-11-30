'use client';

import { Box, Container, Link, Stack, Typography } from '@mui/material';
import {
  HUD_ART_PENDING,
  LICENSING_LINE,
  LO_SUPPLIED_STATE_NOTE,
  NOT_A_COMMITMENT_LINE,
  TECHNOLOGY_LINE,
  equalHousingLabel,
} from '@/lib/lo/compliance';
import type { PublicLoProfile } from '@/lib/lo/display';

function NmlsRecordLink({ href, id, label }: { href: string; id: string; label: string }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {id}
    </Link>
  );
}

/**
 * Compliance footer for a public loan officer page.
 * The technology line is plain text and stays even if other Dett branding is removed.
 */
export function LoComplianceFooter({ profile }: { profile: PublicLoProfile }) {
  const housingLabel = equalHousingLabel(profile.equalHousingVariant);

  return (
    <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', py: { xs: 3, md: 4 } }}>
      <Container maxWidth="lg">
        <Stack spacing={1.25}>
          <Typography variant="body2" component="p">
            {TECHNOLOGY_LINE}
          </Typography>

          {profile.nmlsId ? (
            <Typography variant="body2" component="p">
              {profile.fullName}
              {', NMLS ID '}
              <NmlsRecordLink
                href={profile.nmlsUrl}
                id={profile.nmlsId}
                label={`NMLS ID ${profile.nmlsId} on NMLS Consumer Access`}
              />
            </Typography>
          ) : (
            <Typography variant="body2" component="p">{profile.fullName}</Typography>
          )}

          {profile.companyLine ? (
            <Typography variant="body2" component="p">
              {profile.companyLine}
            </Typography>
          ) : null}
          {profile.companyNmlsId && profile.companyNmlsUrl ? (
            <Typography variant="body2" component="p">
              {'Company NMLS ID '}
              <NmlsRecordLink
                href={profile.companyNmlsUrl}
                id={profile.companyNmlsId}
                label={`Company NMLS ID ${profile.companyNmlsId} on NMLS Consumer Access`}
              />
            </Typography>
          ) : null}
          {profile.address ? (
            <Typography variant="body2" component="p">
              {profile.address}
            </Typography>
          ) : null}
          {profile.phone ? (
            <Typography variant="body2" component="p">
              {profile.phoneHref ? (
                <Link href={profile.phoneHref}>{profile.phone}</Link>
              ) : (
                profile.phone
              )}
            </Typography>
          ) : null}

          <Typography variant="body2" component="p">
            {LICENSING_LINE}
          </Typography>

          {profile.stateDisclosureLines.length > 0 ? (
            <Box component="section" aria-label={LO_SUPPLIED_STATE_NOTE}>
              <Typography variant="body2" component="p">
                {LO_SUPPLIED_STATE_NOTE}
              </Typography>
              {profile.stateDisclosureLines.map((line) => (
                <Typography key={line.code} variant="body2" component="p">
                  {line.code}: {line.text}
                </Typography>
              ))}
            </Box>
          ) : null}

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              role="img"
              data-hud-logo="placeholder"
              aria-label={`${HUD_ART_PENDING}. Placeholder for the official HUD Equal Housing logo.`}
              sx={{
                width: 88,
                height: 72,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                px: 0.75,
                border: '2px dashed',
                borderColor: 'text.secondary',
                bgcolor: 'grey.100',
                color: 'text.secondary',
                fontSize: 11,
                lineHeight: 1.25,
                fontWeight: 600,
              }}
            >
              {HUD_ART_PENDING}
            </Box>
            <Typography variant="body2" component="p">
              {housingLabel}
            </Typography>
          </Stack>

          <Typography variant="body2" component="p">
            {NOT_A_COMMITMENT_LINE}
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
