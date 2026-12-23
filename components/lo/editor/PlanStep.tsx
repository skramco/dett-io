'use client';

import { Box, Typography } from '@mui/material';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LoDraftProfile } from '@/lib/lo/auth/slugClaim';
import {
  AUTO_RENEWAL_AGREE_LABEL,
  BASE_MONTH_DOLLARS,
  BASE_PLAN_INCLUDED,
  BRANDING_ADDON_NAME,
  BRANDING_ADDON_SUBLINE,
  CREDIT_POLICY_SENTENCE,
  FLYER_PRICE_SENTENCE,
  autoRenewalTerms,
  BASE_YEAR_DOLLARS,
  EXTRA_ALL_DOLLARS,
  EXTRA_EACH_DOLLARS,
  FREE_FLYERS_PER_NMLS,
  FREE_PLAN_INCLUDED,
  PAGE_COST_DOLLARS,
  PROPERTY_PAGE_LIFE_DAYS,
  REMOVE_BRAND_DOLLARS,
  SOLO_PLAN_NAME,
  YEARLY_DISCOUNT_PERCENT,
  extraCalculatorCount,
  planDueToday,
  extraCalculatorCost,
  planMoney,
  type BillingPeriod,
  type CalculatorAddon,
} from '@/lib/lo/editorPlan';
import { EditorCard, FlowButton, Note, editorColors } from '@/components/lo/editor/ui';

const CATALOG_COUNT = 16;

export function PlanStep({
  slug,
  pickCount,
  billing,
  onBilling,
  addon,
  onAddon,
  removeBranding,
  onRemoveBranding,
  profile,
  subscriptionActive,
  checkoutAvailable,
  checkoutNotice,
  pending,
  creditCents,
  nmlsVerified,
  onCheckout,
}: {
  slug: string;
  pickCount: number;
  billing: BillingPeriod;
  onBilling: (billing: BillingPeriod) => void;
  addon: CalculatorAddon;
  onAddon: (addon: CalculatorAddon) => void;
  removeBranding: boolean;
  onRemoveBranding: (value: boolean) => void;
  profile: LoDraftProfile;
  subscriptionActive: boolean;
  checkoutAvailable: boolean;
  checkoutNotice: 'success' | 'cancel' | null;
  pending: boolean;
  /** Legacy credit left from the old $20 pack. Spent on flyers before the card. */
  creditCents: number;
  nmlsVerified: boolean;
  onCheckout: () => void;
}) {
  const annual = billing === 'annual';
  const extras = extraCalculatorCount(pickCount);
  const due = planDueToday({ billing, addon, pickCount, removeBranding });
  const onFree = !profile.billing_exempt && !subscriptionActive;
  // Which plan card the LO is looking at. The free plan has no billing period and no add-ons.
  const [selected, setSelected] = useState<'free' | 'solo'>(onFree && !checkoutNotice ? 'free' : 'solo');
  const freeSelected = selected === 'free';
  const selectKeys = (plan: 'free' | 'solo') => (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelected(plan);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Typography component="h1" sx={{ fontSize: { xs: 23, sm: 28 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
            Your plan
          </Typography>
          <Typography sx={{ color: editorColors.muted, mt: 0.5, mb: 0, maxWidth: 640 }}>
            Start free. QR codes are free on every plan. Upgrade when you want more calculators, borrower tools and flyers.
          </Typography>
        </Box>
        {freeSelected ? null : (
        <Box role="group" aria-label="Billing period" sx={{ display: 'inline-flex', bgcolor: '#EEF0F4', borderRadius: '6px', p: '4px', gap: '4px' }}>
          <FlowButton kind="text" size="sm" type="button" aria-pressed={!annual} onClick={() => onBilling('monthly')} sx={{ borderRadius: '4px', bgcolor: !annual ? '#fff' : 'transparent', color: !annual ? editorColors.blue : editorColors.muted }}>
            Monthly
          </FlowButton>
          <FlowButton kind="text" size="sm" type="button" aria-pressed={annual} onClick={() => onBilling('annual')} sx={{ borderRadius: '4px', bgcolor: annual ? '#fff' : 'transparent', color: annual ? editorColors.blue : editorColors.muted }}>
            Annual
            <Box component="span" sx={{ ml: 0.75, px: 0.75, py: '1px', borderRadius: '999px', bgcolor: '#E3F4E8', color: '#1B6B34', fontSize: 11.5, fontWeight: 700 }}>
              Save {YEARLY_DISCOUNT_PERCENT}%
            </Box>
          </FlowButton>
        </Box>
        )}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0,1fr) 320px' }, gap: 3, alignItems: 'start' }}>
        <Box>
          {checkoutNotice === 'cancel' ? (
            <Note tone="warn">Checkout was canceled. You are still on the free plan.</Note>
          ) : null}
          {checkoutNotice === 'success' ? (
            <Note tone="info">Stripe checkout finished. Paid features turn on as soon as the subscription is active.</Note>
          ) : null}

          <Box role="radiogroup" aria-label="Plan">
          <Box role="radio" aria-checked={freeSelected} tabIndex={0} onClick={() => setSelected('free')} onKeyDown={selectKeys('free')} sx={{ cursor: 'pointer', borderRadius: '10px', '&:focus-visible': { outline: '3px solid #BBD5F5' } }}>
          <EditorCard sx={{ border: `2px solid ${freeSelected ? editorColors.blue : editorColors.line}` }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
              <Box>
                <Typography component="h2" sx={{ fontSize: 18, fontWeight: 700, m: 0 }}>
                  Free
                </Typography>
                <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>
                  {onFree ? 'Your current plan. ' : ''}No credit card needed.
                </Box>
              </Box>
              <Box sx={{ fontSize: 38, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>$0</Box>
            </Box>
            <Box component="ul" sx={{ listStyle: 'none', m: '12px 0 0', p: 0, columns: { xs: 1, sm: 2 }, columnGap: 3 }}>
              {FREE_PLAN_INCLUDED.map((item) => (
                <Box component="li" key={item} sx={{ display: 'flex', gap: 1, mb: 1, fontSize: 14.5, breakInside: 'avoid' }}>
                  <Box component="span" sx={{ color: editorColors.ok, fontWeight: 700 }} aria-hidden>
                    ✓
                  </Box>
                  <span>{item}</span>
                </Box>
              ))}
            </Box>
            <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>
              Free pages publish after we verify your NMLS ID and state licenses, like every Dett.io page.
            </Box>
          </EditorCard>
          </Box>

          <Box role="radio" aria-checked={!freeSelected} tabIndex={0} onClick={() => setSelected('solo')} onKeyDown={selectKeys('solo')} sx={{ cursor: 'pointer', borderRadius: '10px', '&:focus-visible': { outline: '3px solid #BBD5F5' } }}>
          <EditorCard sx={{ border: `2px solid ${freeSelected ? editorColors.line : editorColors.blue}` }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
              <Box>
                <Typography component="h2" sx={{ fontSize: 18, fontWeight: 700, m: 0 }}>
                  {SOLO_PLAN_NAME}
                </Typography>
                <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>
                  {subscriptionActive && !profile.billing_exempt ? 'Your current plan.' : 'Everything in Free, plus:'}
                </Box>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Box sx={{ fontSize: 38, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
                  {annual ? '$54' : '$5'}
                  <Box component="small" sx={{ fontSize: 15, fontWeight: 500, color: editorColors.muted }}>
                    {annual ? '/yr' : '/mo'}
                  </Box>
                </Box>
                <Box sx={{ color: editorColors.muted, fontSize: 12.5 }}>
                  {annual ? 'About $4.50/mo, billed yearly' : 'Billed monthly'}
                </Box>
              </Box>
            </Box>
            <Box component="ul" sx={{ listStyle: 'none', m: '12px 0 0', p: 0, columns: { xs: 1, sm: 2 }, columnGap: 3 }}>
              {BASE_PLAN_INCLUDED.map((item) => (
                <Box component="li" key={item} sx={{ display: 'flex', gap: 1, mb: 1, fontSize: 14.5, breakInside: 'avoid' }}>
                  <Box component="span" sx={{ color: editorColors.ok, fontWeight: 700 }} aria-hidden>
                    ✓
                  </Box>
                  <span>{item}</span>
                </Box>
              ))}
            </Box>
          </EditorCard>
          </Box>
          </Box>

          {freeSelected ? (
            <EditorCard title="Add-ons">
              <Box sx={{ fontSize: 14.5 }}>
                Add-ons come with the {SOLO_PLAN_NAME} plan: extra calculators, removing Dett branding, and more property flyers after your first {FREE_FLYERS_PER_NMLS} free ones.
              </Box>
              <Box sx={{ mt: 1.5 }}>
                <FlowButton kind="secondary" size="sm" type="button" onClick={() => setSelected('solo')}>
                  See {SOLO_PLAN_NAME}
                </FlowButton>
              </Box>
            </EditorCard>
          ) : (
          <EditorCard title="Add-ons" sub="Billed monthly. Turn on or off anytime.">
            <Box sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: editorColors.muted, mb: 1 }}>
              Extra calculators · you have {extras} beyond your 4
            </Box>
            <AddonOption
              checked={addon === 'none'}
              title="No extras"
              detail="Keep 4 calculators."
              onClick={() => onAddon('none')}
            />
            <AddonOption
              checked={addon === 'each'}
              title={`$${EXTRA_EACH_DOLLARS}/mo each`}
              detail={extras ? `${extras} extra = ${planMoney(extras * EXTRA_EACH_DOLLARS)}/mo` : 'Pay only for the extras you add.'}
              onClick={() => onAddon('each')}
            />
            <AddonOption
              checked={addon === 'all'}
              title={`All extras, $${EXTRA_ALL_DOLLARS}/mo`}
              detail={`All ${CATALOG_COUNT - 4} more calculators. Best value at 3 or more.`}
              onClick={() => onAddon('all')}
            />
            {addon === 'none' && extras > 0 ? (
              <Note tone="info">
                No extras keeps the first 4 calculators, with Affordability first. The others come off the page when the plan updates. Swapping a pick is free.
              </Note>
            ) : null}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 1.5, borderTop: `1px solid ${editorColors.line}`, mt: 1 }}>
              <Box>
                <b>{BRANDING_ADDON_NAME}</b> <Box component="span" sx={{ fontWeight: 700, fontSize: 13.5 }}>${REMOVE_BRAND_DOLLARS}/mo</Box>
                <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>{BRANDING_ADDON_SUBLINE}</Box>
              </Box>
              <Toggle checked={removeBranding} label={BRANDING_ADDON_NAME} onClick={() => onRemoveBranding(!removeBranding)} />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 1.5, borderTop: `1px solid ${editorColors.line}`, alignItems: 'center' }}>
              <Box>
                <b>Property flyers</b> <Box component="span" sx={{ fontWeight: 700, fontSize: 13.5 }}>${PAGE_COST_DOLLARS} each</Box>
                <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>
                  {FLYER_PRICE_SENTENCE} {CREDIT_POLICY_SENTENCE} Free flyers work on any plan. No card is charged when you publish. Free flyers are counted per NMLS ID, not per account. Co-branded with a Realtor, with your calculators prefilled and a QR code. Each flyer lasts {PROPERTY_PAGE_LIFE_DAYS} days, then redirects to your main page, dett.io/lo/{slug}.
                </Box>
                {creditCents >= 100 ? (
                  <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>
                    You have {planMoney(creditCents / 100)} of credit for flyers.
                  </Box>
                ) : null}
              </Box>
              <Box sx={{ bgcolor: '#EEF0F4', color: '#434A56', borderRadius: '4px', px: 1.25, py: 0.25, fontSize: 12.5, fontWeight: 700, flex: 'none' }}>
                {FREE_FLYERS_PER_NMLS} free
              </Box>
            </Box>
          </EditorCard>
          )}
        </Box>

        <Box sx={{ position: { lg: 'sticky' }, top: 84 }}>
          {freeSelected ? (
          <EditorCard title="Summary" sub="Free plan">
            <SummaryRow label="Free plan" value="$0.00/mo" />
            <SummaryRow label="Total due today" value="$0.00" strong />
            <Box sx={{ fontSize: 14, mt: 1.75 }}>
              {onFree
                ? 'You are on the free plan. Your page can publish without a card. No card is needed.'
                : 'To move to the free plan, open your dashboard and choose Switch to free plan. Your paid features stay until the end of the period.'}
            </Box>
            {!onFree && !profile.billing_exempt ? (
              <Box sx={{ mt: 1.5 }}>
                <FlowButton kind="secondary" size="sm" href="/lo/dashboard#plan">
                  Open dashboard
                </FlowButton>
              </Box>
            ) : null}
            {onFree ? (
              <FlowButton kind="primary" type="button" onClick={() => setSelected('solo')} sx={{ width: '100%', mt: 1.75 }}>
                Upgrade to {SOLO_PLAN_NAME}
              </FlowButton>
            ) : null}
          </EditorCard>
          ) : (
          <EditorCard title="Summary" sub={`${SOLO_PLAN_NAME}, ${annual ? 'annual' : 'monthly'} billing`}>
            <SummaryRow label={SOLO_PLAN_NAME} value={annual ? `${planMoney(BASE_YEAR_DOLLARS)}/yr` : `${planMoney(BASE_MONTH_DOLLARS)}/mo`} />
            <SummaryRow
              label={`Extra calculators${addon === 'each' ? ` (${extras} x $1)` : addon === 'all' ? ' (All)' : ''}`}
              value={`${planMoney(extraCalculatorCost(addon, pickCount))}/mo`}
            />
            <SummaryRow label={BRANDING_ADDON_NAME} value={removeBranding ? `${planMoney(REMOVE_BRAND_DOLLARS)}/mo` : 'Off'} />
            <SummaryRow label={annual ? 'Add-ons total' : 'Monthly total'} value={annual ? `${planMoney(due.addonsMonthly)}/mo` : `${planMoney(BASE_MONTH_DOLLARS + due.addonsMonthly)}/mo`} strong />
            {annual ? <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 0.5 }}>Base billed yearly, add-ons billed monthly.</Box> : null}
            <Box sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: editorColors.muted, mt: 2, mb: 1 }}>
              Due today
            </Box>
            <SummaryRow label={annual ? 'Base (1 year) + first month of add-ons' : 'First month'} value={planMoney(due.subscription)} />
            <SummaryRow label="Total due today" value={planMoney(due.total)} strong />
            <SubscriptionActions
              renewalTerms={autoRenewalTerms(billing, BASE_MONTH_DOLLARS + due.addonsMonthly)}
              profile={profile}
              subscriptionActive={subscriptionActive}
              checkoutAvailable={checkoutAvailable}
              nmlsVerified={nmlsVerified}
              pending={pending}
              onCheckout={onCheckout}
            />
            <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 1.25 }}>
              Payment is handled by Stripe Checkout. Plan changes use Stripe&apos;s standard proration. If you cancel, your page stays live until the end of the period. You can switch to the free plan from your dashboard.
            </Box>
          </EditorCard>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function AddonOption({
  checked,
  title,
  detail,
  onClick,
}: {
  checked: boolean;
  title: ReactNode;
  detail: string;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      sx={{
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-start',
        width: '100%',
        textAlign: 'left',
        border: `1.5px solid ${checked ? editorColors.blue : editorColors.line}`,
        bgcolor: checked ? editorColors.blueTint : '#fff',
        borderRadius: '6px',
        p: '14px',
        mb: 1.25,
        cursor: 'pointer',
        font: 'inherit',
        color: 'inherit',
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 20,
          height: 20,
          borderRadius: '50%',
          border: `2px solid ${checked ? editorColors.blue : '#9AA3B1'}`,
          flex: 'none',
          mt: '2px',
          display: 'grid',
          placeItems: 'center',
          '&::after': checked
            ? { content: '""', width: 10, height: 10, borderRadius: '50%', bgcolor: editorColors.blue }
            : undefined,
        }}
      />
      <Box sx={{ flex: 1 }}>
        <Box sx={{ fontWeight: 700 }}>{title}</Box>
        <Box sx={{ fontSize: 13, color: editorColors.muted }}>{detail}</Box>
      </Box>
    </Box>
  );
}

function Toggle({ checked, label, onClick }: { checked: boolean; label: string; onClick: () => void }) {
  return (
    <Box
      component="button"
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      sx={{
        position: 'relative',
        width: 44,
        height: 26,
        borderRadius: '9999px',
        border: 0,
        bgcolor: checked ? editorColors.blue : '#C4CAD4',
        cursor: 'pointer',
        flex: 'none',
        p: 0,
        '&::after': {
          content: '""',
          position: 'absolute',
          top: 3,
          left: checked ? 21 : 3,
          width: 20,
          height: 20,
          borderRadius: '50%',
          bgcolor: '#fff',
        },
      }}
    />
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 0.75, fontSize: strong ? 15 : 14, fontWeight: strong ? 700 : 400, borderTop: strong ? `1px solid ${editorColors.line}` : 0, mt: strong ? 0.5 : 0 }}>
      <span>{label}</span>
      <span>{value}</span>
    </Box>
  );
}

function SubscriptionActions({
  renewalTerms,
  profile,
  subscriptionActive,
  checkoutAvailable,
  nmlsVerified,
  pending,
  onCheckout,
}: {
  /** Shown directly above the checkout button, same size as the text around it. */
  renewalTerms: string;
  profile: LoDraftProfile;
  subscriptionActive: boolean;
  checkoutAvailable: boolean;
  nmlsVerified: boolean;
  pending: boolean;
  onCheckout: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const canCheckout = nmlsVerified && checkoutAvailable && !profile.billing_exempt;
  return (
    <Box sx={{ mt: 1.75 }}>
      {profile.billing_exempt ? <Box sx={{ fontSize: 14, mb: 1 }}>This sample page does not need a subscription.</Box> : null}
      {!profile.billing_exempt && subscriptionActive ? (
        <Box sx={{ fontSize: 14, mb: 1 }}>The {SOLO_PLAN_NAME} plan is active.</Box>
      ) : null}
      {!profile.billing_exempt && !subscriptionActive ? (
        <Box sx={{ fontSize: 14, mb: 1 }}>
          You are on the free plan. Upgrade any time. Payment details are entered on Stripe.
        </Box>
      ) : null}
      {!nmlsVerified && !profile.billing_exempt ? (
        <Box sx={{ fontSize: 14, mb: 1 }}>Upgrading opens after Dett.io approves your NMLS ID. It is pending authorization.</Box>
      ) : null}
      {canCheckout ? (
        <Box data-auto-renewal="" sx={{ fontSize: 14, mb: 1.25 }}>
          <Box component="p" sx={{ m: 0, mb: 1 }}>
            {renewalTerms}
          </Box>
          <Box component="label" sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', cursor: 'pointer' }}>
            <Box
              component="input"
              type="checkbox"
              checked={agreed}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setAgreed(event.target.checked)}
              sx={{ mt: '3px' }}
            />
            <span>{AUTO_RENEWAL_AGREE_LABEL}</span>
          </Box>
        </Box>
      ) : null}
      {nmlsVerified && !subscriptionActive && checkoutAvailable && !profile.billing_exempt ? (
        <FlowButton type="button" kind="primary" disabled={pending || !agreed} onClick={onCheckout} sx={{ width: '100%' }}>
          Upgrade with Stripe
        </FlowButton>
      ) : null}
      {nmlsVerified && subscriptionActive && checkoutAvailable && !profile.billing_exempt ? (
        <FlowButton type="button" kind="primary" disabled={pending || !agreed} onClick={onCheckout} sx={{ width: '100%' }}>
          Update plan
        </FlowButton>
      ) : null}
      {nmlsVerified && !subscriptionActive && !checkoutAvailable && !profile.billing_exempt ? (
        <Box sx={{ fontSize: 14 }}>Upgrading is not available right now. Your free page is not affected.</Box>
      ) : null}
    </Box>
  );
}
