import type { SupabaseClient } from '@supabase/supabase-js';
import { FlyerQuotaChangedError, type FlyerChargeKind } from '@/lib/lo/flyerPricing';
import { picksForResolvedPlan } from '@/lib/lo/entitlements';
import type { ResolvedLoPlan } from '@/lib/lo/editorPlan';
import { editorPicksFromList, planCalculatorPickWrites } from '@/lib/lo/editor';
import { propertyPageExpiresAt } from '@/lib/lo/propertyPages';
import type { LoCalculatorPick } from '@/lib/lo/profile';
import type { Database, Json } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

/** Credit balance in cents: bought credit packs, old packs, and adjustments, minus flyers. */
export async function loCreditBalanceCents(service: Client, profileId: string): Promise<number> {
  const { data, error } = await service.from('lo_credit_ledger').select('amount_cents').eq('profile_id', profileId);
  if (error) throw new Error('credit lookup failed');
  return (data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
}

export async function insertExemptPropertyPage(
  service: Client,
  profileId: string,
  now: Date,
  flyer: Json | null = null,
): Promise<string> {
  const publishedAt = now.toISOString();
  const { data, error } = await service
    .from('lo_property_pages')
    .insert({
      profile_id: profileId,
      published_at: publishedAt,
      expires_at: propertyPageExpiresAt(now).toISOString(),
      flyer,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error('property page save failed');
  return data.id;
}

/** Free flyers this NMLS ID has used, across every account that ever held it. */
export async function freeFlyersUsed(service: Client, nmlsId: string): Promise<number> {
  const { count, error } = await service
    .from('lo_flyer_usage')
    .select('id', { count: 'exact', head: true })
    .eq('nmls_id', nmlsId)
    .eq('charge', 'free');
  if (error) throw new Error('flyer usage lookup failed');
  return count ?? 0;
}

/**
 * Runs lo_publish_flyer(). LF001 means the free flyers or the credit ran
 * out between the read and the write, so the caller prices the flyer again.
 */
export async function publishFlyerRow(
  service: Client,
  input: { profileId: string; flyer: Json; kind: FlyerChargeKind },
): Promise<string> {
  const { data, error } = await service.rpc('lo_publish_flyer', {
    target_id: input.profileId,
    flyer_data: input.flyer,
    charge_kind: input.kind,
  });
  if (error?.code === 'LF001') throw new FlyerQuotaChangedError();
  if (error || typeof data !== 'string') throw new Error('flyer save failed');
  return data;
}

/**
 * Adds a bought credit pack to the ledger. Idempotent on the Checkout
 * Session id, so the webhook and the success return can both call it.
 */
export async function grantCreditPack(
  service: Client,
  input: { profileId: string; sessionId: string; amountCents: number },
): Promise<'granted' | 'duplicate'> {
  const { error } = await service.from('lo_credit_ledger').insert({
    profile_id: input.profileId,
    amount_cents: input.amountCents,
    reason: 'credit_pack',
    stripe_ref: input.sessionId,
  });
  if (error?.code === '23505') return 'duplicate';
  if (error) throw new Error('credit grant failed');
  return 'granted';
}

/** Records one Stripe payment for the admin page. Idempotent on the Stripe id. */
export async function recordPayment(
  service: Client,
  input: {
    profileId: string | null;
    stripeRef: string;
    kind: 'subscription' | 'credit_pack';
    amountCents: number;
    currency: string;
    paidAt: string;
  },
): Promise<void> {
  const { error } = await service.from('lo_payments').upsert(
    {
      profile_id: input.profileId,
      stripe_ref: input.stripeRef,
      kind: input.kind,
      amount_cents: input.amountCents,
      currency: input.currency,
      paid_at: input.paidAt,
    },
    { onConflict: 'stripe_ref', ignoreDuplicates: true },
  );
  if (error) throw new Error('payment record failed');
}

/** Service-role pick replace. Affordability stays. Used after a paid plan change. */
export async function replaceCalculatorPicks(
  service: Client,
  profileId: string,
  next: readonly LoCalculatorPick[],
): Promise<void> {
  const { data, error } = await service
    .from('lo_profile_calculators')
    .select('calculator_slug, sort_order')
    .eq('profile_id', profileId);
  if (error) throw new Error('calculator lookup failed');
  const current = (data ?? []).map((row) => ({
    calculator_slug: row.calculator_slug,
    sort_order: row.sort_order,
  }));
  const writes = planCalculatorPickWrites(current, next);
  for (const slug of writes.deleteSlugs) {
    const deleted = await service.from('lo_profile_calculators').delete().eq('profile_id', profileId).eq('calculator_slug', slug);
    if (deleted.error) throw new Error('calculator save failed');
  }
  for (const update of [...writes.tempUpdates, ...writes.finalUpdates]) {
    const saved = await service
      .from('lo_profile_calculators')
      .update({ sort_order: update.sort_order })
      .eq('profile_id', profileId)
      .eq('calculator_slug', update.calculator_slug);
    if (saved.error) throw new Error('calculator save failed');
  }
  if (writes.inserts.length > 0) {
    const inserted = await service.from('lo_profile_calculators').insert(
      writes.inserts.map((pick) => ({
        profile_id: profileId,
        calculator_slug: pick.calculator_slug,
        sort_order: pick.sort_order,
      })),
    );
    if (inserted.error) throw new Error('calculator save failed');
  }
}

export async function replaceEntitledPicks(
  service: Client,
  profileId: string,
  slugs: readonly string[],
  plan: ResolvedLoPlan,
): Promise<LoCalculatorPick[]> {
  const parsed = editorPicksFromList([...slugs]);
  const next = picksForResolvedPlan(parsed.ok ? parsed.picks : [], plan);
  await replaceCalculatorPicks(service, profileId, next);
  return next;
}
