import { cache } from 'react';
import { toOwnerPreviewProfile, toPublicLoProfile, type PublicLoProfile } from '@/lib/lo/display';
import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { loadLoCalculatorPicks, loadOwnerDraftCalculatorPicks } from '@/lib/lo/loadPicks';
import { loadPublishableLoProfile, loadOwnerDraftLoProfile } from '@/lib/lo/loadProfile';
import { resolveLoPageKind } from '@/lib/lo/previewAccess';

export type LoPageModel =
  | { kind: 'public' | 'preview'; profile: PublicLoProfile; picks: LoPickInput[] }
  | { kind: 'not-found' };

/**
 * Publishable profiles use the anon client.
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
    const profile = toPublicLoProfile(publishable);
    if (!profile) return { kind: 'not-found' };
    const picks = await loadLoCalculatorPicks(publishable.id);
    return { kind: 'public', profile, picks };
  }

  if (kind === 'preview' && ownerDraft) {
    const picks = await loadOwnerDraftCalculatorPicks(ownerDraft.id);
    return { kind: 'preview', profile: toOwnerPreviewProfile(ownerDraft), picks };
  }

  return { kind: 'not-found' };
});
