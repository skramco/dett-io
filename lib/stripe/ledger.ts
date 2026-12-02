import type { SupabaseClient } from '@supabase/supabase-js';
import { picksForResolvedPlan } from '@/lib/lo/entitlements';
import { OPENING_CREDIT_CENTS, TOP_UP_AMOUNT_CENTS } from '@/lib/lo/editorPlan';
import type { ResolvedLoPlan } from '@/lib/lo/editorPlan';
import { editorPicksFromList, planCalculatorPickWrites } from '@/lib/lo/editor';
import { propertyPageExpiresAt } from '@/lib/lo/propertyPages';
import type { LoCalculatorPick } from '@/lib/lo/profile';
import type { Database, Json } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

export async function loCreditBalanceCents(service: Client, profileId: string): Promise<number> {
  const { data, error } = await service.from('lo_credit_ledger').select('amount_cents').eq('profile_id', profileId);
  if (error) throw new Error('credit lookup failed');
  return (data ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
}

export async function loOpeningCreditGranted(service: Client, profileId: string): Promise<boolean> {
  const { count, error } = await service
    .from('lo_credit_ledger')
    .select('id', { count: 'exact', head: true })
    .eq('profile_id', profileId)
    .eq('reason', 'opening_pack');
  if (error) throw new Error('credit lookup failed');
  return (count ?? 0) > 0;
}

/** Inserts the opening pack once per Checkout Session id. */
export async function grantOpeningCredit(service: Client, profileId: string, sessionId: string): Promise<'granted' | 'duplicate'> {
  const { error } = await service.from('lo_credit_ledger').insert({
    profile_id: profileId,
    amount_cents: OPENING_CREDIT_CENTS,
    reason: 'opening_pack',
    stripe_ref: sessionId,
  });
  if (error) {
    if (error.code === '23505') return 'duplicate';
    throw new Error('credit grant failed');
  }
  return 'granted';
}

export async function grantTopUpCredit(service: Client, profileId: string, paymentIntentId: string): Promise<'granted' | 'duplicate'> {
  const { error } = await service.from('lo_credit_ledger').insert({
    profile_id: profileId,
    amount_cents: TOP_UP_AMOUNT_CENTS,
    reason: 'top_up',
    stripe_ref: paymentIntentId,
  });
  if (error) {
    if (error.code === '23505') return 'duplicate';
    throw new Error('credit grant failed');
  }
  return 'granted';
}

export async function claimTopUp(service: Client, profileId: string): Promise<boolean> {
  const { data, error } = await service.rpc('lo_claim_top_up', { target_id: profileId });
  if (error) throw new Error('top-up lock failed');
  return data === true;
}

export async function releaseTopUp(service: Client, profileId: string): Promise<void> {
  const { error } = await service.rpc('lo_release_top_up', { target_id: profileId });
  if (error) throw new Error('top-up lock failed');
}

export async function setPendingTopUpIntent(service: Client, profileId: string, intentId: string | null): Promise<void> {
  const patch: Database['public']['Tables']['lo_billing']['Update'] = { pending_top_up_intent: intentId };
  if (intentId === null) patch.top_up_failed = false;
  const { error } = await service.from('lo_billing').update(patch).eq('profile_id', profileId);
  if (error) throw new Error('top-up save failed');
}

export async function markTopUpFailed(service: Client, profileId: string): Promise<void> {
  const { error } = await service.from('lo_billing').update({ top_up_failed: true }).eq('profile_id', profileId);
  if (error) throw new Error('top-up save failed');
}

export async function debitPropertyPage(service: Client, profileId: string, flyer: Json | null = null): Promise<string> {
  const { data, error } = await service.rpc('lo_debit_property_page', { target_id: profileId, flyer_data: flyer });
  if (error || !data) throw new Error(error?.message ?? 'property page debit failed');
  return data;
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
