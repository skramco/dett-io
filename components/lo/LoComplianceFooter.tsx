'use client';

import { Box, Link, Typography } from '@mui/material';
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

const wrapSx = {
  maxWidth: 1160,
  mx: 'auto',
  px: { xs: 2, md: 3 },
} as const;

/**
 * Two footer bands for a public loan officer page.
 * The technology line is the first text in the DOM so it stays plain text,
 * ahead of every link. Flex order paints the about band above the Dett bar.
 */
export function LoComplianceFooter({ profile }: { profile: PublicLoProfile }) {
  const housingLabel = equalHousingLabel(profile.equalHousingVariant);

  return (
    <Box component="footer" sx={{ display: 'flex', flexDirection: 'column', mt: 3.5 }}>
      <Box
        sx={{
          order: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: '#F6F7F9',
        }}
      >
        <Box
          sx={{
            ...wrapSx,
            py: 1.75,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="body2" component="p" sx={{ m: 0 }}>
              {TECHNOLOGY_LINE}
            </Typography>
            {profile.showPoweredBy ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75, color: 'text.primary', fontWeight: 600, fontSize: 12 }}>
                <span>Powered by</span>
                <Box
                  role="img"
                  aria-label="Dett.io"
                  sx={{
                    width: 72,
                    height: 18,
                    backgroundImage: 'url(/logo.png)',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: 'contain',
                    backgroundPosition: 'left center',
                  }}
                />
              </Box>
            ) : null}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.75, fontSize: 12 }}>
            <Link href="/privacy" color="text.secondary" underline="hover">Privacy</Link>
            <Link href="/terms" color="text.secondary" underline="hover">Terms</Link>
            <Link href="/methodology" color="text.secondary" underline="hover">How the math works</Link>
          </Box>
        </Box>
      </Box>

      <Box sx={{ order: 1, bgcolor: '#fff', borderTop: '1px solid', borderColor: 'divider' }}>
        <Box
          sx={{
            ...wrapSx,
            py: 3.5,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.3fr 1fr' },
            gap: 3.5,
          }}
        >
          <Box>
            <Typography
              component="h2"
              sx={{ m: 0, mb: 1, fontSize: 13, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}
            >
              About this loan officer
            </Typography>
            <Typography variant="body2" component="p" color="text.secondary">
              {profile.fullName}
              {profile.nmlsId ? (
                <>
                  {', NMLS ID '}
                  <NmlsRecordLink
                    href={profile.nmlsUrl}
                    id={profile.nmlsId}
                    label={`NMLS ID ${profile.nmlsId} on NMLS Consumer Access`}
                  />
                </>
              ) : null}
            </Typography>
            {profile.companyLine ? (
              <Typography variant="body2" component="p" color="text.secondary">
                {profile.companyLine}
              </Typography>
            ) : null}
            {profile.companyNmlsId && profile.companyNmlsUrl ? (
              <Typography variant="body2" component="p" color="text.secondary">
                {'Company NMLS ID '}
                <NmlsRecordLink
                  href={profile.companyNmlsUrl}
                  id={profile.companyNmlsId}
                  label={`Company NMLS ID ${profile.companyNmlsId} on NMLS Consumer Access`}
                />
              </Typography>
            ) : null}
            {profile.address ? (
              <Typography variant="body2" component="p" color="text.secondary">
                {profile.address}
              </Typography>
            ) : null}
            {profile.phone ? (
              <Typography variant="body2" component="p" color="text.secondary">
                {profile.phoneHref ? <Link href={profile.phoneHref}>{profile.phone}</Link> : profile.phone}
              </Typography>
            ) : null}
            {profile.stateDisclosureLines.length > 0 ? (
              <Box component="section" aria-label={LO_SUPPLIED_STATE_NOTE}>
                {profile.stateDisclosureLines.map((line) => (
                  <Typography key={line.code} variant="body2" component="p" color="text.secondary">
                    {line.code}: {line.text}
                  </Typography>
                ))}
                <Typography variant="body2" component="p" color="text.secondary">
                  {LO_SUPPLIED_STATE_NOTE}
                </Typography>
              </Box>
            ) : null}
            <Typography variant="body2" component="p" color="text.secondary">
              {LICENSING_LINE}
            </Typography>
            <Typography variant="body2" component="p" color="text.secondary">
              {NOT_A_COMMITMENT_LINE}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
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
            <Box>
              <Typography
                component="h2"
                sx={{ m: 0, mb: 1, fontSize: 13, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}
              >
                {housingLabel}
              </Typography>
              <Typography variant="body2" component="p" color="text.secondary">
                {housingLabel}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
