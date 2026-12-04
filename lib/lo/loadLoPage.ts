import { cache } from 'react';
import { toOwnerPreviewProfile, toPublicLoProfile, type PublicLoProfile } from '@/lib/lo/display';
import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { loadLoCalculatorPicks, loadOwnerDraftCalculatorPicks } from '@/lib/lo/loadPicks';
import { loadPublishableLoProfile, loadOwnerDraftLoProfile } from '@/lib/lo/loadProfile';
import { resolveLoPageKind } from '@/lib/lo/previewAccess';
import { loPlanTier, visiblePicksForTier } from '@/lib/lo/tier';

export type LoPageModel =
  | { kind: 'public' | 'preview'; profile: PublicLoProfile; picks: LoPickInput[] }
  | { kind: 'not-found' };

/**
 * Hosts an admin allowlisted for this company's apply links. Any failure
 * gives none, so the note falls back to "Opens a site chosen by ...".
 */
async function loadApplyHosts(companyNmlsId: string | null | undefined): Promise<string[]> {
  const id = companyNmlsId?.trim();
  if (!id) return [];
  try {
    const { supabase } = await import('@/lib/supabase/client');
    const { data, error } = await supabase.from('lo_company_apply_hosts').select('host').eq('company_nmls_id', id).limit(50);
    if (error || !data) return [];
    return data.map((row) => row.host);
  } catch {
    return [];
  }
}

/**
 * Publishable profiles use the anon client. A free page shows only the one
 * calculator the LO picked; the saved paid picks stay stored.
 * Anything else is loaded with the signed-in owner session, or not found.
 */
export const loadLoPageModel = cache(async (slug: string): Promise<LoPageModel> => {
  const publishable = await loadPublishableLoProfile(slug);
  const ownerDraft = publishable ? null : await loadOwnerDraftLoProfile(slug);
  const kind = resolveLoPageKind({
    publishable,
    ownerDraft,
    viewerUserId: ownerDraft?.owner_user_id ?? null,
  });

  if (kind === 'public' && publishable) {
    const profile = toPublicLoProfile(publishable, await loadApplyHosts(publishable.company_nmls_id));
    if (!profile) return { kind: 'not-found' };
    const saved = await loadLoCalculatorPicks(publishable.id);
    const picks = visiblePicksForTier(loPlanTier(publishable), saved, publishable.free_calculator_slug);
    return { kind: 'public', profile, picks };
  }

  if (kind === 'preview' && ownerDraft) {
    const saved = await loadOwnerDraftCalculatorPicks(ownerDraft.id);
    const picks = visiblePicksForTier(loPlanTier(ownerDraft), saved, ownerDraft.free_calculator_slug);
    const hosts = await loadApplyHosts(ownerDraft.company_nmls_id);
    return { kind: 'preview', profile: toOwnerPreviewProfile(ownerDraft, hosts), picks };
  }

  return { kind: 'not-found' };
});
