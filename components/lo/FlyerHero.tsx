'use client';

import { Avatar, Box, Typography } from '@mui/material';
import { useState } from 'react';
import type { PublicLoProfile } from '@/lib/lo/display';
import { FLYER_DATA_DISCLAIMER, flyerFactLine, type FlyerData, type FlyerRealtor } from '@/lib/lo/flyer';
import { formatCurrency } from '@/lib/format';

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function PersonCard({
  role,
  name,
  photoUrl,
  lines,
  phone,
  email,
  bio = null,
}: {
  bio?: string | null;
  role: string;
  name: string;
  photoUrl: string | null;
  lines: string[];
  phone: string | null;
  email: string | null;
}) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flex: '1 1 240px', minWidth: 0 }}>
      <Avatar src={photoUrl ?? undefined} alt="" sx={{ width: 56, height: 56, bgcolor: 'brand.color', color: 'brand.on', fontWeight: 700 }}>
        {initialsOf(name)}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'text.secondary' }}>
          {role}
        </Typography>
        <Typography sx={{ fontWeight: 700, fontSize: 16, lineHeight: 1.3 }}>{name}</Typography>
        {lines.map((line) => (
          <Typography key={line} sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.35 }}>
            {line}
          </Typography>
        ))}
        {bio ? (
          <Typography sx={{ fontSize: 13, mt: 0.5, lineHeight: 1.45 }}>{bio}</Typography>
        ) : null}
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', fontSize: 13, mt: 0.25 }}>
          {phone ? (
            <Box component="a" href={`tel:${phone.replace(/[^0-9+]/g, '')}`} sx={{ color: 'primary.main' }}>
              {phone}
            </Box>
          ) : null}
          {email ? (
            <Box component="a" href={`mailto:${email}`} sx={{ color: 'primary.main', overflowWrap: 'anywhere' }}>
              {email}
            </Box>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}

function realtorLines(realtor: FlyerRealtor): string[] {
  const lines: string[] = [];
  if (realtor.brokerage) lines.push(realtor.brokerage);
  if (realtor.license) lines.push(`License ${realtor.license}`);
  return lines;
}

/** Listing header for a co-branded flyer page. Sits above the officer's calculators. */
export function FlyerHero({
  flyer,
  profile,
  throughDate,
}: {
  flyer: FlyerData;
  profile: PublicLoProfile;
  throughDate: string;
}) {
  const [active, setActive] = useState(0);
  const photos = flyer.photos;
  const main = photos[Math.min(active, photos.length - 1)] ?? null;
  const facts = flyerFactLine(flyer);

  return (
    <Box component="section" aria-label="Property" sx={{ bgcolor: '#fff', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box sx={{ maxWidth: 1160, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 4 } }}>
        <Box sx={{ display: 'grid', gap: { xs: 2, md: 3 }, gridTemplateColumns: { xs: '1fr', md: photos.length ? '3fr 2fr' : '1fr' } }}>
          {main ? (
            <Box>
              <Box
                component="img"
                src={main}
                alt={`Photo of ${flyer.address}`}
                sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: '8px', display: 'block', bgcolor: '#EEF0F4' }}
              />
              {photos.length > 1 ? (
                <Box sx={{ display: 'flex', gap: 1, mt: 1, overflowX: 'auto', pb: 0.5 }}>
                  {photos.map((photo, index) => (
                    <Box
                      key={photo}
                      component="button"
                      type="button"
                      aria-label={`Show photo ${index + 1}`}
                      aria-pressed={index === active}
                      onClick={() => setActive(index)}
                      sx={{
                        p: 0,
                        border: '2px solid',
                        borderColor: index === active ? 'primary.main' : 'transparent',
                        borderRadius: '6px',
                        bgcolor: 'transparent',
                        cursor: 'pointer',
                        flex: 'none',
                      }}
                    >
                      <Box component="img" src={photo} alt="" sx={{ width: 72, height: 54, objectFit: 'cover', borderRadius: '4px', display: 'block' }} />
                    </Box>
                  ))}
                </Box>
              ) : null}
            </Box>
          ) : null}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
            <Box>
              {flyer.listPrice !== null ? (
                <Typography sx={{ fontSize: { xs: 28, md: 34 }, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                  {formatCurrency(flyer.listPrice)}
                </Typography>
              ) : null}
              <Typography component="h1" sx={{ fontSize: { xs: 18, md: 20 }, fontWeight: 600, mt: 0.5 }}>
                {flyer.address}
              </Typography>
              {facts.length ? (
                <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>{facts.join(' · ')}</Typography>
              ) : null}
              {flyer.headline ? <Typography sx={{ mt: 1 }}>{flyer.headline}</Typography> : null}
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 1 }}>
              {flyer.annualPropertyTax !== null ? (
                <Stat label="Property tax / yr" value={formatCurrency(flyer.annualPropertyTax)} />
              ) : null}
              {flyer.hoaMonthly !== null ? <Stat label="HOA / mo" value={formatCurrency(flyer.hoaMonthly)} /> : null}
              {flyer.insuranceAnnual !== null ? (
                <Stat label="Insurance est. / yr" value={formatCurrency(flyer.insuranceAnnual)} />
              ) : null}
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
              <PersonCard
                role="Loan officer"
                name={profile.fullName}
                photoUrl={profile.photoUrl}
                lines={[profile.companyLine, `NMLS #${profile.nmlsId}`].filter(Boolean)}
                phone={profile.phone}
                email={profile.email}
              />
              {flyer.realtor ? (
                <PersonCard
                  role="Listing agent"
                  name={flyer.realtor.name}
                  photoUrl={flyer.realtor.photoUrl}
                  lines={realtorLines(flyer.realtor)}
                  phone={flyer.realtor.phone}
                  email={flyer.realtor.email}
                  bio={flyer.realtor.bio}
                />
              ) : null}
            </Box>
          </Box>
        </Box>
        <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 2 }}>
          {flyer.photoSource === 'listing' ? 'Listing photos courtesy of the listing brokerage. ' : ''}
          {FLYER_DATA_DISCLAIMER} {throughDate ? `This flyer is available through ${throughDate}.` : ''}
        </Typography>
      </Box>
    </Box>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ bgcolor: '#F6F7F9', borderRadius: '6px', px: 1.5, py: 1 }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontWeight: 700 }}>{value}</Typography>
    </Box>
  );
}
