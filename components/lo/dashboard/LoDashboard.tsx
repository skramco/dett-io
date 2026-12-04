'use client';

import { Box } from '@mui/material';
import { useState } from 'react';
import { QrCodePanel } from '@/components/lo/QrCodePanel';
import { EditorCard, FlowButton, Note, editorColors, editorInputSx } from '@/components/lo/editor/ui';
import { EMBED_CALCULATORS } from '@/lib/embed/catalog';
import { withQrSource } from '@/lib/lo/analytics';
import type { LoDashboardData, LoPageStatus } from '@/lib/lo/dashboard';
import { CREDIT_PACK_DOLLARS, CREDIT_PACK_FLYERS, SOLO_PLAN_NAME } from '@/lib/lo/editorPlan';
import { flyersCovered } from '@/lib/lo/flyerPricing';
import { loPageUrl } from '@/lib/lo/publicUrls';
import { preapprovalLabel } from '@/lib/lo/preapprovalLabel';
import { UPGRADE_PROMPTS } from '@/lib/lo/tier';

const STATUS_COPY: Record<LoPageStatus, { label: string; tone: 'ok' | 'warn' | 'info'; body: string }> = {
  live: { label: 'Live', tone: 'ok', body: 'Your page is public. Share the link or the QR code.' },
  pending_authorization: {
    label: 'Pending authorization',
    tone: 'info',
    body: 'Dett.io reviews every NMLS ID by hand. Your page stays private until your NMLS ID is approved. You can keep editing while you wait.',
  },
  not_approved: {
    label: 'Not approved',
    tone: 'warn',
    body: 'Dett.io could not approve this NMLS ID. Check it in your profile, or email support@dett.io.',
  },
  plan_ended: {
    label: 'Plan ended',
    tone: 'warn',
    body: 'Your paid plan ended, so your page is private. Resubscribe, or switch to the free plan below.',
  },
  draft: { label: 'Draft', tone: 'info', body: 'Your page is private until you publish it in the editor.' },
};

function calculatorName(slug: string): string {
  return EMBED_CALCULATORS.find((calculator) => calculator.slug === slug)?.name ?? slug;
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Box sx={{ border: `1px solid ${editorColors.line}`, borderRadius: '8px', p: 1.5, minWidth: 0 }}>
      <Box sx={{ color: editorColors.muted, fontSize: 12.5 }}>{label}</Box>
      <Box sx={{ fontSize: 22, fontWeight: 700, mt: 0.25 }}>{value}</Box>
    </Box>
  );
}

const statGridSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' },
  gap: 1.25,
} as const;

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; error?: string; url?: string }> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; url?: string };
    return { ok: response.ok && json.ok === true, error: json.error, url: json.url };
  } catch {
    return { ok: false };
  }
}

export function LoDashboard({
  data,
  creditPackAvailable,
  creditNotice,
}: {
  data: LoDashboardData;
  creditPackAvailable: boolean;
  creditNotice: 'added' | 'pending' | 'canceled' | null;
}) {
  const { profile, tier, status, billing, analytics } = data;
  const applyLabel = preapprovalLabel(profile.preapproval_label);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const [freePick, setFreePick] = useState<string>(data.picks[0] ?? '');
  const [showDowngrade, setShowDowngrade] = useState(false);
  const statusCopy = STATUS_COPY[status];
  const pageUrl = loPageUrl(profile.slug);
  const periodEnd = formatDate(billing?.currentPeriodEnd ?? null);
  const paidFeatures = tier === 'paid' || tier === 'exempt';

  async function changePlan(action: 'cancel' | 'downgrade' | 'resume' | 'free') {
    setBusy(action);
    setMessage(null);
    const result = await postJson('/api/lo/subscription', { action, free_calculator_slug: freePick || undefined });
    if (result.ok) {
      window.location.reload();
      return;
    }
    setBusy(null);
    setMessage({ tone: 'warn', text: result.error ?? 'That change did not go through. Try again shortly.' });
  }

  async function buyCredits() {
    setBusy('credits');
    setMessage(null);
    const result = await postJson('/api/lo/credits', {});
    if (result.ok && result.url) {
      window.location.assign(result.url);
      return;
    }
    setBusy(null);
    setMessage({ tone: 'warn', text: result.error ?? 'Buying credits is not available right now. Try again shortly.' });
  }

  const pendingDowngrade = billing?.cancelAtPeriodEnd && profile.free_plan_chosen;
  const pendingCancel = billing?.cancelAtPeriodEnd && !profile.free_plan_chosen;

  return (
    <Box sx={{ maxWidth: 880, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 3, sm: 4 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Box component="h1" sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
            {profile.full_name ? `Hi, ${profile.full_name.split(' ')[0]}` : 'Your dashboard'}
          </Box>
          <Box sx={{ color: editorColors.muted, mt: 0.5 }}>Your page, plan, credits, and visits in one place.</Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <FlowButton kind="primary" href="/lo/edit">
            Edit my page
          </FlowButton>
          {status === 'live' ? (
            <FlowButton kind="secondary" href={pageUrl} target="_blank" rel="noopener">
              View my page
            </FlowButton>
          ) : null}
        </Box>
      </Box>

      {creditNotice === 'added' ? <Note tone="ok">Your credit pack was added.</Note> : null}
      {creditNotice === 'pending' ? (
        <Note tone="info">Your payment went through. Your credit shows here within a minute. Refresh to see it.</Note>
      ) : null}
      {creditNotice === 'canceled' ? <Note tone="info">No credit pack was bought.</Note> : null}
      {message ? <Note tone={message.tone}>{message.text}</Note> : null}

      <EditorCard title="Your page" sx={{ mt: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Box
            component="span"
            data-testid="lo-dashboard-status"
            sx={{
              fontSize: 13,
              fontWeight: 700,
              px: 1.25,
              py: 0.5,
              borderRadius: '999px',
              bgcolor: statusCopy.tone === 'ok' ? editorColors.okBg : statusCopy.tone === 'warn' ? editorColors.warnBg : editorColors.blueTint,
              color: statusCopy.tone === 'ok' ? editorColors.ok : statusCopy.tone === 'warn' ? editorColors.warn : editorColors.blue,
            }}
          >
            {statusCopy.label}
          </Box>
          <Box component="span" sx={{ color: editorColors.muted, fontSize: 14, wordBreak: 'break-all' }}>
            {pageUrl}
          </Box>
        </Box>
        <Box sx={{ mt: 1.25, fontSize: 14.5 }}>{statusCopy.body}</Box>
        {status === 'draft' && !data.ready ? (
          <Note tone="info">A few items still need filling in. The editor lists what is left on the Preview & publish step.</Note>
        ) : null}
        {status === 'draft' && data.ready ? (
          <Box sx={{ mt: 1.5 }}>
            <FlowButton kind="secondary" size="sm" href="/lo/edit#preview">
              Publish my page
            </FlowButton>
          </Box>
        ) : null}
        {status === 'live' ? (
          <Box sx={{ mt: 2 }}>
            <QrCodePanel url={withQrSource(pageUrl)} fileBase={`dett-${profile.slug}`} caption="Scans of this code count in your visits." />
          </Box>
        ) : null}
      </EditorCard>

      <Box id="plan">
        <EditorCard title="Plan">
          {tier === 'exempt' ? <Box sx={{ fontSize: 14.5 }}>This is a sample page. It has every feature and no plan to manage.</Box> : null}

          {tier === 'free' ? (
            <>
              <Box sx={{ fontSize: 14.5 }}>
                Free plan.{' '}
                {data.freeCalculator ? `Your calculator: ${calculatorName(data.freeCalculator)}.` : 'Pick your one calculator in the editor to publish.'}
              </Box>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <FlowButton kind="primary" size="sm" href="/lo/edit#plan">
                  Upgrade
                </FlowButton>
                <FlowButton kind="secondary" size="sm" href="/lo/edit#calculators">
                  Change calculator
                </FlowButton>
              </Box>
            </>
          ) : null}

          {tier === 'paid' ? (
            <>
              <Box sx={{ fontSize: 14.5 }}>
                {SOLO_PLAN_NAME} plan{billing?.period ? `, billed ${billing.period === 'annual' ? 'yearly' : 'monthly'}` : ''}.
                {periodEnd && !billing?.cancelAtPeriodEnd ? ` Renews ${periodEnd}.` : ''}
              </Box>
              {pendingCancel ? (
                <Note tone="warn">
                  Your plan is canceled. Your page stays live until {periodEnd ?? 'the end of this period'}, then it goes private.
                </Note>
              ) : null}
              {pendingDowngrade ? (
                <Note tone="info">
                  On {periodEnd ?? 'the end of this period'} your page moves to the free plan with{' '}
                  {data.freeCalculator ? calculatorName(data.freeCalculator) : 'one calculator'}. It stays live.
                </Note>
              ) : null}
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {billing?.cancelAtPeriodEnd ? (
                  <FlowButton kind="primary" size="sm" disabled={busy !== null} onClick={() => changePlan('resume')}>
                    {busy === 'resume' ? 'Saving...' : 'Keep my paid plan'}
                  </FlowButton>
                ) : (
                  <>
                    <FlowButton kind="secondary" size="sm" href="/lo/edit#plan">
                      Change plan or add-ons
                    </FlowButton>
                    <FlowButton kind="secondary" size="sm" disabled={busy !== null} onClick={() => setShowDowngrade((open) => !open)}>
                      Switch to free plan
                    </FlowButton>
                    <FlowButton kind="text" size="sm" disabled={busy !== null} onClick={() => changePlan('cancel')}>
                      {busy === 'cancel' ? 'Canceling...' : 'Cancel plan'}
                    </FlowButton>
                  </>
                )}
              </Box>
              {!billing?.cancelAtPeriodEnd ? (
                <Box sx={{ color: editorColors.muted, fontSize: 13, mt: 1 }}>
                  Canceling keeps your page live until {periodEnd ?? 'the end of this period'}, then it goes private.
                </Box>
              ) : null}
            </>
          ) : null}

          {tier === 'lapsed' ? (
            <>
              <Box sx={{ fontSize: 14.5 }}>Your paid plan ended. Resubscribe, or keep your page live for free with one calculator.</Box>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <FlowButton kind="primary" size="sm" href="/lo/edit#plan">
                  Resubscribe
                </FlowButton>
              </Box>
            </>
          ) : null}

          {(tier === 'paid' && showDowngrade && !billing?.cancelAtPeriodEnd) || tier === 'lapsed' ? (
            <Box sx={{ mt: 2, borderTop: `1px solid ${editorColors.line}`, pt: 2 }}>
              <Box component="label" htmlFor="lo-free-pick" sx={{ display: 'block', fontWeight: 600, fontSize: 14, mb: '6px' }}>
                Keep one calculator on the free plan
              </Box>
              {data.picks.length ? (
                <>
                  <Box
                    component="select"
                    id="lo-free-pick"
                    value={freePick}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setFreePick(event.target.value)}
                    sx={{ ...editorInputSx, maxWidth: 360 }}
                  >
                    {data.picks.map((slug) => (
                      <option key={slug} value={slug}>
                        {calculatorName(slug)}
                      </option>
                    ))}
                  </Box>
                  <Box sx={{ mt: 1.25 }}>
                    <FlowButton
                      kind="primary"
                      size="sm"
                      disabled={busy !== null || !freePick}
                      onClick={() => changePlan(tier === 'lapsed' ? 'free' : 'downgrade')}
                    >
                      {busy === 'downgrade' || busy === 'free'
                        ? 'Saving...'
                        : tier === 'lapsed'
                          ? 'Switch to free plan'
                          : `Switch to free on ${periodEnd ?? 'renewal'}`}
                    </FlowButton>
                  </Box>
                  <Box sx={{ color: editorColors.muted, fontSize: 13, mt: 1 }}>
                    {tier === 'lapsed'
                      ? 'Your page goes live again once it is approved and published.'
                      : 'You keep every paid feature until then. You will not be charged again.'}
                  </Box>
                </>
              ) : (
                <Box sx={{ fontSize: 14 }}>Add a calculator to your page in the editor first.</Box>
              )}
            </Box>
          ) : null}
        </EditorCard>
      </Box>

      <Box id="credits">
        <EditorCard
          title="Property flyers and credits"
          sub={
            tier === 'free'
              ? `Your first 2 flyers are free. More flyers come with the ${SOLO_PLAN_NAME} plan, at $2 of credit each.`
              : 'Your first 2 flyers are free. After that, each flyer uses $2 of credit.'
          }
        >
          {tier === 'exempt' ? (
            <Box sx={{ fontSize: 14.5 }}>Sample pages publish flyers at no cost.</Box>
          ) : (
            <>
              <Box sx={statGridSx}>
                <Stat label="Credit balance" value={dollars(data.creditCents)} />
                {paidFeatures ? <Stat label="Flyers your credit covers" value={flyersCovered(data.creditCents)} /> : null}
                <Stat label="Free flyers left" value={data.freeFlyersLeft ?? '-'} />
              </Box>
              {paidFeatures ? (
                creditPackAvailable ? (
                  <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                    <FlowButton kind="primary" size="sm" disabled={busy !== null} onClick={buyCredits}>
                      {busy === 'credits' ? 'Opening checkout...' : `Buy $${CREDIT_PACK_DOLLARS} of credit`}
                    </FlowButton>
                    <Box sx={{ color: editorColors.muted, fontSize: 13 }}>Covers {CREDIT_PACK_FLYERS} flyers. Credit does not expire.</Box>
                  </Box>
                ) : (
                  <Note tone="info">Credit packs are not on sale yet. Your free flyers still work.</Note>
                )
              ) : (
                <Note tone="info">{UPGRADE_PROMPTS.flyers}</Note>
              )}
            </>
          )}
          <Box sx={{ mt: 2, fontSize: 14 }}>
            {data.activeFlyers} active of {data.totalFlyers} published.{' '}
            {paidFeatures || (tier === 'free' && data.freeFlyersLeft !== 0) ? (
              <Box component="a" href="/lo/flyers" sx={{ color: editorColors.blue, fontWeight: 600 }}>
                Make a flyer
              </Box>
            ) : null}
          </Box>
        </EditorCard>
      </Box>

      <EditorCard title="Visits" sub="Last 30 days.">
        {analytics ? (
          <>
            <Box sx={statGridSx}>
              <Stat label="Page views" value={analytics.pageViews} />
              <Stat label="QR code scans" value={analytics.qrScans} />
              <Stat label="Calculator opens" value={analytics.calculatorOpens} />
              <Stat label="Flyer views" value={analytics.flyerViews} />
              <Stat label="Shares" value={analytics.shares} />
              <Stat label="Leads" value={analytics.leads} />
              <Stat label={`"${applyLabel}" clicks`} value={analytics.buttonClicks.apply} />
              <Stat label="Call and Email clicks" value={analytics.buttonClicks.call + analytics.buttonClicks.email} />
            </Box>
            <Box sx={{ mt: 2.5 }}>
              <Box sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>Views per day</Box>
              <DailyBars daily={analytics.daily} />
            </Box>
            {analytics.calculators.length ? (
              <Box sx={{ mt: 2.5 }}>
                <Box sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>Most opened calculators</Box>
                {analytics.calculators.slice(0, 8).map((row) => (
                  <Box key={row.slug} sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, py: 0.5, borderBottom: `1px solid ${editorColors.line}` }}>
                    <span>{calculatorName(row.slug)}</span>
                    <span>{row.count}</span>
                  </Box>
                ))}
              </Box>
            ) : null}
          </>
        ) : (
          <>
            <Box sx={statGridSx}>
              <Stat label="Page visits, last 30 days" value={data.pageViews30 ?? '-'} />
              <Stat label={`"${applyLabel}" clicks`} value={data.buttonClicks30?.apply ?? '-'} />
              <Stat
                label="Call and Email clicks"
                value={data.buttonClicks30 ? data.buttonClicks30.call + data.buttonClicks30.email : '-'}
              />
            </Box>
            <Box sx={{ fontSize: 14.5, mt: 2 }}>{UPGRADE_PROMPTS.analytics}</Box>
            {tier === 'free' ? (
              <Box sx={{ mt: 1.5 }}>
                <FlowButton kind="secondary" size="sm" href="/lo/edit#plan">
                  See paid plan
                </FlowButton>
              </Box>
            ) : null}
          </>
        )}
      </EditorCard>
    </Box>
  );
}

function DailyBars({ daily }: { daily: { date: string; views: number }[] }) {
  const max = Math.max(1, ...daily.map((day) => day.views));
  return (
    <Box
      role="img"
      aria-label={`Views per day. Highest day: ${max === 1 && daily.every((day) => day.views === 0) ? 0 : max}.`}
      sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 80 }}
    >
      {daily.map((day) => (
        <Box
          key={day.date}
          title={`${day.date}: ${day.views}`}
          sx={{
            flex: 1,
            minWidth: 0,
            height: `${Math.max(2, (day.views / max) * 100)}%`,
            bgcolor: day.views ? editorColors.blue : editorColors.line,
            borderRadius: '2px 2px 0 0',
          }}
        />
      ))}
    </Box>
  );
}
