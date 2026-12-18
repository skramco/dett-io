'use client';

import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { EditorCard, FlowButton, Note, editorColors } from '@/components/lo/editor/ui';
import { REALTOR_HOW_MATCHED_LINE, REALTOR_NOT_FOR_REFERRALS_LINE, REALTOR_PRIVACY_LINE } from '@/lib/realtor/copy';
import type { RealtorInsights, RealtorListing, RealtorLoanOfficer } from '@/lib/realtor/insights';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const whole = new Intl.NumberFormat('en-US');

function day(iso: string | null): string {
  if (!iso) return 'never';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function Stat({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <Box sx={{ bgcolor: '#fff', border: `1px solid ${editorColors.line}`, borderRadius: '10px', p: 2 }}>
      <Box sx={{ color: editorColors.muted, fontSize: 13, fontWeight: 600 }}>{label}</Box>
      <Box sx={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', mt: 0.5 }}>{whole.format(value)}</Box>
      {sub ? <Box sx={{ color: editorColors.muted, fontSize: 12.5 }}>{sub}</Box> : null}
    </Box>
  );
}

function OfficerLine({ officer }: { officer: RealtorLoanOfficer }) {
  const detail = [officer.company, officer.nmlsId ? `NMLS ${officer.nmlsId}` : null].filter(Boolean).join(' · ');
  return (
    <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', minWidth: 0 }}>
      {officer.photoUrl ? (
        <Box component="img" src={officer.photoUrl} alt="" sx={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />
      ) : (
        <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: editorColors.blueTint, color: editorColors.blue, display: 'grid', placeItems: 'center', fontWeight: 700, flex: 'none' }}>
          {officer.name.slice(0, 1).toUpperCase()}
        </Box>
      )}
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ fontWeight: 700 }}>
          {officer.pageUrl ? (
            <Box component="a" href={officer.pageUrl} target="_blank" rel="noopener" sx={{ color: 'inherit' }}>
              {officer.name}
            </Box>
          ) : (
            officer.name
          )}
        </Box>
        {detail ? <Box sx={{ color: editorColors.muted, fontSize: 13 }}>{detail}</Box> : null}
      </Box>
    </Box>
  );
}

function ListingCard({ listing }: { listing: RealtorListing }) {
  return (
    <EditorCard sx={{ p: 0, overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', gap: 2, p: { xs: 2, sm: 2.5 }, alignItems: 'center', borderBottom: `1px solid ${editorColors.line}` }}>
        {listing.photoUrl ? (
          <Box component="img" src={listing.photoUrl} alt="" sx={{ width: 96, height: 72, borderRadius: '6px', objectFit: 'cover', flex: 'none' }} />
        ) : null}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography component="h3" sx={{ fontWeight: 800, fontSize: 17, m: 0 }}>
            {listing.address}
          </Typography>
          <Box sx={{ color: editorColors.muted, fontSize: 13.5 }}>
            {[listing.listPrice ? money.format(listing.listPrice) : null, listing.mlsNumber ? `MLS ${listing.mlsNumber}` : null]
              .filter(Boolean)
              .join(' · ')}
          </Box>
        </Box>
        <Box sx={{ textAlign: 'right', flex: 'none' }}>
          <Box sx={{ fontSize: 24, fontWeight: 800 }}>{whole.format(listing.views)}</Box>
          <Box sx={{ color: editorColors.muted, fontSize: 12.5 }}>views</Box>
        </Box>
      </Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {listing.promotions.map((promotion) => (
          <Box
            component="li"
            key={promotion.pageId}
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'minmax(0,1fr) auto' },
              gap: 1.5,
              alignItems: 'center',
              px: { xs: 2, sm: 2.5 },
              py: 1.75,
              '& + &': { borderTop: `1px solid ${editorColors.line}` },
            }}
          >
            <OfficerLine officer={promotion.officer} />
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', fontSize: 13.5 }}>
              <Box>
                <b>{whole.format(promotion.views)}</b> views
                {promotion.qrViews ? <Box component="span" sx={{ color: editorColors.muted }}> ({whole.format(promotion.qrViews)} from QR)</Box> : null}
              </Box>
              <Box sx={{ color: editorColors.muted }}>{whole.format(promotion.views30d)} in 30 days</Box>
              <Box
                sx={{
                  borderRadius: '4px',
                  px: 1,
                  py: '2px',
                  fontSize: 12,
                  fontWeight: 700,
                  bgcolor: promotion.live ? editorColors.okBg : '#EEF0F4',
                  color: promotion.live ? editorColors.ok : '#434A56',
                }}
              >
                {promotion.live ? `Live until ${day(promotion.expiresAt)}` : `Ended ${day(promotion.expiresAt)}`}
              </Box>
              {promotion.flyerUrl ? (
                <Box component="a" href={promotion.flyerUrl} target="_blank" rel="noopener" sx={{ color: editorColors.blue, fontWeight: 600 }}>
                  Open flyer
                </Box>
              ) : null}
            </Box>
          </Box>
        ))}
      </Box>
    </EditorCard>
  );
}

export function RealtorDashboard({ email, insights }: { email: string; insights: RealtorInsights | null }) {
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch('/api/realtors/auth/sign-out', { method: 'POST' });
    } finally {
      window.location.assign('/realtors');
    }
  }

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto', px: 2, py: { xs: 3, sm: 5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Box sx={{ flex: 1, minWidth: 240 }}>
          <Typography component="h1" sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
            {insights?.agentName ? `${insights.agentName}'s listings on Dett` : 'Your listings on Dett'}
          </Typography>
          <Typography sx={{ color: editorColors.muted, mt: 0.5 }}>Signed in as {email}</Typography>
        </Box>
        <FlowButton kind="secondary" size="sm" type="button" disabled={signingOut} onClick={() => void signOut()}>
          Sign out
        </FlowButton>
      </Box>

      {!insights ? (
        <Note tone="warn">Listing insights are not available right now. Try again shortly.</Note>
      ) : insights.listings.length === 0 ? (
        <EditorCard title="No flyers yet" sub={REALTOR_HOW_MATCHED_LINE}>
          <Typography sx={{ fontSize: 14 }}>
            When a loan officer makes a Dett flyer for one of your listings and shows your email on it, it will appear here
            with its view counts.
          </Typography>
        </EditorCard>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 3 }}>
            <Stat label="Listings promoted" value={insights.totals.listings} />
            <Stat label="Loan officers" value={insights.totals.officers} />
            <Stat label="Live flyers" value={insights.totals.liveFlyers} />
            <Stat label="Flyer views" value={insights.totals.views} sub={`${whole.format(insights.totals.views30d)} in the last 30 days`} />
          </Box>

          <EditorCard title="Loan officers promoting your listings" sub="Ranked by views across all of your listings.">
            <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
              {insights.officers.map((total) => (
                <Box
                  component="li"
                  key={total.officer.slug}
                  sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', py: 1.25, '& + &': { borderTop: `1px solid ${editorColors.line}` } }}
                >
                  <Box sx={{ flex: 1, minWidth: 220 }}>
                    <OfficerLine officer={total.officer} />
                  </Box>
                  <Box sx={{ fontSize: 13.5, color: editorColors.muted }}>
                    {total.listings} {total.listings === 1 ? 'listing' : 'listings'} · {total.flyers} {total.flyers === 1 ? 'flyer' : 'flyers'}
                  </Box>
                  <Box sx={{ fontSize: 13.5, minWidth: 90, textAlign: 'right' }}>
                    <b>{whole.format(total.views)}</b> views
                  </Box>
                </Box>
              ))}
            </Box>
          </EditorCard>

          <Typography component="h2" sx={{ fontSize: 20, fontWeight: 800, mt: 4, mb: 1.5 }}>
            Your listings
          </Typography>
          {insights.listings.map((listing) => (
            <ListingCard key={listing.key} listing={listing} />
          ))}
          <Typography sx={{ color: editorColors.muted, fontSize: 13 }}>{REALTOR_HOW_MATCHED_LINE}</Typography>
        </>
      )}

      <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 4, display: 'grid', gap: 1 }}>
        <Box component="p" sx={{ m: 0 }}>
          A view is one visit to a flyer page (known bots are not counted). QR views came from scanning the code on a
          printed flyer.
        </Box>
        <Box component="p" sx={{ m: 0 }}>{REALTOR_PRIVACY_LINE}</Box>
        <Box component="p" sx={{ m: 0 }}>{REALTOR_NOT_FOR_REFERRALS_LINE}</Box>
        <Box component="p" sx={{ m: 0 }}>Dett.io is a DBA of Knowe LLC and is not a lender.</Box>
      </Box>
    </Box>
  );
}
