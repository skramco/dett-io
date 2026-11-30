import type { LoProfileRow } from '@/lib/lo/loadProfile';

export type LoPageKind = 'public' | 'preview' | 'not-found';

/**
 * Public rows render for everyone.
 * An unpublished row renders only for its signed-in owner.
 * There is no public preview query.
 */
export function resolveLoPageKind(args: {
  publishable: LoProfileRow | null;
  ownerDraft: LoProfileRow | null;
  viewerUserId: string | null;
}): LoPageKind {
  if (args.publishable) return 'public';
  if (args.ownerDraft && args.viewerUserId && args.ownerDraft.owner_user_id === args.viewerUserId) {
    return 'preview';
  }
  return 'not-found';
}
