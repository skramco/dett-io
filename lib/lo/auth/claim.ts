import { isLoSlug } from '@/lib/lo/display';
import {
  decideSlugClaim,
  draftPatchFromBody,
  normalizeLoSlug,
  slugCandidates,
  suggestSlugAlternatives,
  type DraftPatch,
  type LoDraftProfile,
} from '@/lib/lo/auth/slugClaim';

export interface ClaimStore {
  ownedProfile(userId: string): Promise<LoDraftProfile | null>;
  slugTaken(slugs: readonly string[]): Promise<Set<string>>;
  createProfile(input: { userId: string; slug: string; email: string | null }): Promise<
    | { ok: true; profile: LoDraftProfile }
    | { ok: false; conflict: 'owner' | 'slug' }
  >;
  ensureAffordabilityPick(profileId: string): Promise<void>;
  updateProfile(profileId: string, userId: string, patch: DraftPatch): Promise<LoDraftProfile | null>;
}

export interface LoSessionIdentity {
  id: string;
  email: string | null;
}

export async function checkLoSlug(rawSlug: unknown, store: Pick<ClaimStore, 'slugTaken'>) {
  const slug = normalizeLoSlug(rawSlug);
  if (!isLoSlug(slug)) return { slug, valid: false, available: false, suggestions: [] as string[] };
  const taken = await store.slugTaken([slug, ...slugCandidates(slug)]);
  if (taken.has(slug)) {
    return { slug, valid: true, available: false, suggestions: suggestSlugAlternatives(slug, taken) };
  }
  return { slug, valid: true, available: true, suggestions: [] as string[] };
}

export async function claimLoSlug(user: LoSessionIdentity, rawSlug: unknown, store: ClaimStore) {
  const slug = normalizeLoSlug(rawSlug);
  const owned = await store.ownedProfile(user.id);
  if (owned) {
    await store.ensureAffordabilityPick(owned.id);
    return { status: 200 as const, body: { ok: true as const, created: false, profile: owned } };
  }

  const candidates = isLoSlug(slug) ? [slug, ...slugCandidates(slug)] : [];
  const taken = candidates.length > 0 ? await store.slugTaken(candidates) : new Set<string>();
  const decision = decideSlugClaim({
    slug,
    alreadyOwns: false,
    taken: taken.has(slug),
    takenSlugs: taken,
  });
  if (decision.type === 'invalid') {
    return { status: 400 as const, body: { ok: false as const, reason: 'invalid' as const } };
  }
  if (decision.type === 'taken') {
    return {
      status: 409 as const,
      body: { ok: false as const, reason: 'taken' as const, suggestions: decision.suggestions },
    };
  }

  const created = await store.createProfile({
    userId: user.id,
    slug,
    email: user.email ? user.email.trim().toLowerCase() : null,
  });
  if (!created.ok) {
    if (created.conflict === 'owner') {
      const again = await store.ownedProfile(user.id);
      if (again) {
        await store.ensureAffordabilityPick(again.id);
        return { status: 200 as const, body: { ok: true as const, created: false, profile: again } };
      }
    }
    const againTaken = await store.slugTaken([slug, ...slugCandidates(slug)]);
    return {
      status: 409 as const,
      body: {
        ok: false as const,
        reason: 'taken' as const,
        suggestions: suggestSlugAlternatives(slug, againTaken),
      },
    };
  }

  await store.ensureAffordabilityPick(created.profile.id);
  return { status: 200 as const, body: { ok: true as const, created: true, profile: created.profile } };
}

export async function saveLoDraft(userId: string, body: unknown, store: ClaimStore) {
  const parsed = draftPatchFromBody(body);
  if (!parsed.ok) return { status: 400 as const, body: { ok: false as const, error: parsed.error } };
  const owned = await store.ownedProfile(userId);
  if (!owned) {
    return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before saving a draft.' } };
  }
  const profile = await store.updateProfile(owned.id, userId, parsed.patch);
  if (!profile) {
    return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before saving a draft.' } };
  }
  return { status: 200 as const, body: { ok: true as const, profile } };
}
