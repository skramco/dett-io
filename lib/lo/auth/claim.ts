import {
  COMPANY_APPROVAL_ATTESTATION,
  companyLicensingChanged,
  type CompanyAttestationFields,
} from '@/lib/lo/attestation';
import { isLoSlug } from '@/lib/lo/display';
import { generateStateDisclosures } from '@/lib/lo/stateFooter';
import { loPlanTier } from '@/lib/lo/tier';
import { draftSaveFromBody } from '@/lib/lo/editor';
import type { CalculatorAllowance } from '@/lib/lo/entitlements';
import {
  loProfilePublishChecklist,
  isLoProfileReadyToPublish,
  type LoCalculatorPick,
  type LoProfilePublishFields,
  type PublishChecklistItem,
} from '@/lib/lo/profile';
import {
  decideSlugClaim,
  normalizeLoSlug,
  slugCandidates,
  suggestSlugAlternatives,
  type DraftPatch,
  type LoDraftProfile,
} from '@/lib/lo/auth/slugClaim';

export class LoPublishBlockedError extends Error {
  constructor() {
    super('This page is not ready to publish');
    this.name = 'LoPublishBlockedError';
  }
}

export interface ClaimStore {
  ownedProfile(userId: string): Promise<LoDraftProfile | null>;
  slugTaken(slugs: readonly string[]): Promise<Set<string>>;
  createProfile(input: { userId: string; slug: string; email: string | null }): Promise<
    | { ok: true; profile: LoDraftProfile }
    | { ok: false; conflict: 'owner' | 'slug' }
  >;
  ensureAffordabilityPick(profileId: string): Promise<void>;
  updateProfile(profileId: string, userId: string, patch: DraftPatch): Promise<LoDraftProfile | null>;
  loadPicks(profileId: string): Promise<LoCalculatorPick[]>;
  replacePicks(profileId: string, picks: readonly LoCalculatorPick[]): Promise<void>;
  /** Active non-exempt subscriptions limit how many calculators can be saved. */
  calculatorAllowance(profileId: string): Promise<CalculatorAllowance>;
  setPublished(
    profileId: string,
    userId: string,
    published: boolean,
    attestation: CompanyAttestationFields | null,
  ): Promise<LoDraftProfile | null>;
  /** Service-role write. Clears attestation and unpublishes after a licensing edit. */
  clearCompanyAttestation(profileId: string, userId: string): Promise<LoDraftProfile | null>;
  /** Which database publish rules the saved page fails. Used only to explain a refusal. */
  diagnosePublish?(profileId: string): Promise<PublishChecklistItem[]>;
}

/** Message when Publish is refused. The checks name what is missing. */
export const PUBLISH_BLOCKED_ERROR = 'Publish stays off until the checklist is complete.';

/**
 * Footer lines come from the state rules, never from typed text. A state that
 * still needs a field (such as a license number) gets no line, so publish stays blocked.
 */
export function generatedDisclosures(profile: LoDraftProfile): Record<string, string> {
  return generateStateDisclosures(profile, profile.licensed_states);
}

/** Adds the generated state lines to a draft patch, using the saved row for omitted fields. */
export function withGeneratedDisclosures(owned: LoDraftProfile, patch: DraftPatch): DraftPatch {
  const merged = { ...owned, ...patch } as LoDraftProfile;
  return { ...patch, state_disclosures: generatedDisclosures(merged) };
}

export function draftToPublishFields(profile: LoDraftProfile): LoProfilePublishFields {
  return {
    nmls_manually_verified: profile.nmls_manually_verified,
    nmls_verified_id: profile.nmls_verified_id,
    published: profile.published,
    billing_exempt: profile.billing_exempt,
    subscription_status: profile.subscription_status,
    free_plan_chosen: profile.free_plan_chosen,
    free_calculator_slug: profile.free_calculator_slug,
    temporary_authority_states: profile.temporary_authority_states,
    full_name: profile.full_name,
    individual_nmls_id: profile.individual_nmls_id,
    company_legal_name: profile.company_legal_name,
    company_nmls_id: profile.company_nmls_id,
    address: profile.address,
    phone: profile.phone,
    licensed_states: profile.licensed_states,
    state_disclosures: generatedDisclosures(profile),
    company_attested_at: profile.company_attested_at,
    company_attestation_text: profile.company_attestation_text,
    company_domain: profile.company_domain,
    ny_dfs_lo_confirmed_at: profile.ny_dfs_lo_confirmed_at,
  };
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
  const parsed = draftSaveFromBody(body);
  if (!parsed.ok) return { status: 400 as const, body: { ok: false as const, error: parsed.error } };
  const owned = await store.ownedProfile(userId);
  if (!owned) {
    return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before saving a draft.' } };
  }
  let profile = await store.updateProfile(owned.id, userId, withGeneratedDisclosures(owned, parsed.patch));
  if (!profile) {
    return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before saving a draft.' } };
  }
  const attestationCleared = companyLicensingChanged(owned, parsed.patch);
  if (attestationCleared) {
    const cleared = await store.clearCompanyAttestation(profile.id, userId);
    if (!cleared) {
      return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before saving a draft.' } };
    }
    profile = cleared;
  }
  // Free pages show only free_calculator_slug. Their saved paid picks are
  // left as they are so they come back on upgrade; a free LO cannot add more.
  const tier = loPlanTier(profile);
  if (parsed.picks && (tier === 'paid' || tier === 'exempt')) {
    const allowance = await store.calculatorAllowance(profile.id);
    if (allowance.enforce && parsed.picks.length > allowance.maxPicks) {
      return {
        status: 400 as const,
        body: {
          ok: false as const,
          error: 'More than 4 calculators needs an extras add-on. You can swap a pick, or update the plan. The first 4 stay, with Affordability first.',
        },
      };
    }
    await store.replacePicks(profile.id, parsed.picks);
  }
  const picks = await store.loadPicks(profile.id);
  return { status: 200 as const, body: { ok: true as const, profile, picks, attestationCleared } };
}

export async function setLoPublished(userId: string, body: unknown, store: ClaimStore) {
  const published = readPublishedFlag(body);
  if (published === null) {
    return { status: 400 as const, body: { ok: false as const, error: 'Choose publish or unpublish.' } };
  }
  const owned = await store.ownedProfile(userId);
  if (!owned) {
    return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before publishing.' } };
  }
  const picks = await store.loadPicks(owned.id);
  const attestation = published && readCompanyAttested(body) ? currentCompanyAttestation() : null;
  const stored = draftToPublishFields(owned);
  const fields = published
    ? {
        ...stored,
        company_attested_at: attestation?.company_attested_at ?? null,
        company_attestation_text: attestation?.company_attestation_text ?? null,
      }
    : stored;
  if (published && !isLoProfileReadyToPublish(fields, picks)) {
    return {
      status: 400 as const,
      body: {
        ok: false as const,
        error: PUBLISH_BLOCKED_ERROR,
        checks: loProfilePublishChecklist(fields, picks).filter((item) => !item.met),
      },
    };
  }
  try {
    const profile = await store.setPublished(owned.id, userId, published, attestation);
    if (!profile) {
      return { status: 404 as const, body: { ok: false as const, error: 'Claim a page before publishing.' } };
    }
    return { status: 200 as const, body: { ok: true as const, profile, picks: await store.loadPicks(profile.id) } };
  } catch (error) {
    if (error instanceof LoPublishBlockedError) {
      // The editor's checklist passed but a database rule did not. Name the rule.
      const failed = store.diagnosePublish ? (await store.diagnosePublish(owned.id).catch(() => [])).filter((item) => !item.met) : [];
      return {
        status: 400 as const,
        body: {
          ok: false as const,
          error: PUBLISH_BLOCKED_ERROR,
          checks: failed.length ? failed : [{ id: 'database', label: 'A database publish rule did not pass. Contact Dett.io support.', met: false }],
        },
      };
    }
    throw error;
  }
}

function readPublishedFlag(body: unknown): boolean | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const value = (body as Record<string, unknown>).published;
  return typeof value === 'boolean' ? value : null;
}

function readCompanyAttested(body: unknown): boolean {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  return (body as Record<string, unknown>).company_attested === true;
}

function currentCompanyAttestation(): CompanyAttestationFields {
  return {
    company_attested_at: new Date().toISOString(),
    company_attestation_text: COMPANY_APPROVAL_ATTESTATION,
  };
}
