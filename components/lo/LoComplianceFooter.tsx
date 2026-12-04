'use client';

import type { ReactNode } from 'react';
import { Box, Link, Typography } from '@mui/material';
import {
  LICENSING_LINE,
  LO_SUPPLIED_STATE_NOTE,
  NOT_A_COMMITMENT_LINE,
  TECHNOLOGY_LINE,
  equalHousingLabel,
  equalHousingLogoSrc,
} from '@/lib/lo/compliance';
import { NMLS_CONSUMER_ACCESS_HOST, stateDisclosureRule } from '@/lib/lo/stateDisclosureRules';
import { licensedInSentence, temporaryInSentence } from '@/lib/lo/stateFooter';
import type { PublicLoProfile } from '@/lib/lo/display';

function NmlsRecordLink({ href, id, label }: { href: string; id: string; label: string }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {id}
    </Link>
  );
}

function FooterLine({
  children,
  small = false,
  ...rest
}: {
  children: ReactNode;
  small?: boolean;
  [key: `data-${string}`]: string;
}) {
  return (
    <Typography variant="body2" component="p" color="text.secondary" sx={small ? { fontSize: 12, mt: 0.75 } : undefined} {...rest}>
      {children}
    </Typography>
  );
}

/**
 * State licensing lines from the state rules. Name, company, NMLS IDs, office
 * and phone are already shown above, so the compact form adds only what the
 * selected states require on top of them.
 */
function StateLicensing({ profile }: { profile: PublicLoProfile }) {
  const compact = profile.stateFooter;
  if (!compact && profile.stateDisclosureLines.length === 0) return null;
  return (
    <Box component="section" aria-label="State licensing" data-state-licensing={compact ? 'rules' : 'stored'} sx={{ my: 1 }}>
      {compact ? (
        <>
          {compact.licensedIn.length ? (
            <FooterLine data-licensed-in="">{licensedInSentence(compact.name, compact.licensedIn)}</FooterLine>
          ) : null}
          {compact.temporaryIn.length ? <FooterLine>{temporaryInSentence(compact.temporaryIn)}</FooterLine> : null}
          {compact.contact
            .filter((line) => line.startsWith('Website:'))
            .map((line) => (
              <FooterLine key={line}>{line}</FooterLine>
            ))}
          {compact.stateNotes.map((note) => (
            <FooterLine key={note.code} data-state-line={note.code}>
              <Box component="span" sx={{ fontWeight: 600 }}>{note.code}:</Box> {note.text}
            </FooterLine>
          ))}
        </>
      ) : (
        profile.stateDisclosureLines.map((line) => (
          <FooterLine key={line.code} data-state-line={line.code}>
            <Box component="span" sx={{ fontWeight: 600 }}>{line.code}:</Box> {line.text}
          </FooterLine>
        ))
      )}
      {profile.texasNotice ? (
        <FooterLine small data-texas-notice="">
          {profile.texasNotice}
        </FooterLine>
      ) : null}
      <FooterLine>{LO_SUPPLIED_STATE_NOTE}</FooterLine>
    </Box>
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
/** Virginia wants "NMLS ID # 123 (www.nmlsconsumeraccess.org)" (10VAC5-160-60(A)(2)). */
export function usesConsumerAccessNmlsFormat(profile: Pick<PublicLoProfile, 'licensedStates' | 'temporaryAuthorityStates'>): boolean {
  return [...profile.licensedStates, ...profile.temporaryAuthorityStates].some((code) => stateDisclosureRule(code).nmlsWithConsumerAccess === true);
}

function NmlsId({ href, id, label, withHost }: { href: string; id: string; label: string; withHost: boolean }) {
  return (
    <>
      {withHost ? 'NMLS ID # ' : 'NMLS ID #'}
      <NmlsRecordLink href={href} id={id} label={label} />
      {withHost ? ` (${NMLS_CONSUMER_ACCESS_HOST})` : null}
    </>
  );
}

/** Company contact line with the phone number as a tap-to-call link when it ends the line. */
function ContactLine({ line, phone, phoneHref }: { line: string; phone: string | null; phoneHref: string | null }) {
  const tail = phone ? `${phone}.` : '';
  if (!phone || !phoneHref || !line.endsWith(tail)) return <>{line}</>;
  return (
    <>
      {line.slice(0, line.length - tail.length)}
      <Link href={phoneHref}>{phone}</Link>.
    </>
  );
}

export function LoComplianceFooter({ profile }: { profile: PublicLoProfile }) {
  const housingLabel = equalHousingLabel(profile.equalHousingVariant);
  const withHost = usesConsumerAccessNmlsFormat(profile);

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
            {profile.companyLine ? (
              <Typography variant="body2" component="p" color="text.secondary" data-company-identity="">
                {profile.companyLine}
                {profile.companyNmlsId && profile.companyNmlsUrl ? (
                  <>
                    {' '}
                    <NmlsId
                      href={profile.companyNmlsUrl}
                      id={profile.companyNmlsId}
                      label={`Company NMLS ID ${profile.companyNmlsId} on NMLS Consumer Access`}
                      withHost={withHost}
                    />
                  </>
                ) : null}
              </Typography>
            ) : null}
            <Typography variant="body2" component="p" color="text.secondary" data-lo-identity="">
              {profile.fullName}
              {profile.nmlsId ? (
                <>
                  {' '}
                  <NmlsId
                    href={profile.nmlsUrl}
                    id={profile.nmlsId}
                    label={`NMLS ID ${profile.nmlsId} on NMLS Consumer Access`}
                    withHost={withHost}
                  />
                </>
              ) : null}
            </Typography>
            {profile.companyContactLine ? (
              <Typography variant="body2" component="p" color="text.secondary" data-company-contact="">
                <ContactLine line={profile.companyContactLine} phone={profile.phone} phoneHref={profile.phoneHref} />
              </Typography>
            ) : (
              <>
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
              </>
            )}
            <StateLicensing profile={profile} />
            <Typography variant="body2" component="p" color="text.secondary">
              {LICENSING_LINE}
            </Typography>
            <Typography variant="body2" component="p" color="text.secondary">
              {NOT_A_COMMITMENT_LINE}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
            <Box
              component="img"
              src={equalHousingLogoSrc(profile.equalHousingVariant)}
              alt={housingLabel}
              data-hud-logo={profile.equalHousingVariant}
              width={64}
              height={68}
              sx={{ width: 64, height: 'auto', flexShrink: 0, display: 'block' }}
            />
            <Typography variant="body2" component="p" color="text.secondary" sx={{ fontWeight: 600 }}>
              {housingLabel}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
