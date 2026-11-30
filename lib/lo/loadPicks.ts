import { isCatalogCalculatorSlug } from '@/lib/lo/profile';
import { toNavCalculators, type LoPickInput } from '@/lib/lo/calculatorNav';

export interface LoCalculatorPickRow {
  calculator_slug: string;
  sort_order: number;
}

export type LoCalculatorPickFetcher = (
  profileId: string,
) => Promise<{ data: LoCalculatorPickRow[] | null; error: { message: string } | null }>;

/**
 * Drop unknown slugs and duplicates, keep saved sort order, and lock
 * Affordability first. Does not mutate the input rows.
 */
export function normalizeLoCalculatorPicks(rows: readonly LoCalculatorPickRow[]): LoPickInput[] {
  const inputs: LoPickInput[] = [];
  for (const row of rows) {
    if (!isCatalogCalculatorSlug(row.calculator_slug)) continue;
    if (!Number.isInteger(row.sort_order)) continue;
    inputs.push({ slug: row.calculator_slug, sortOrder: row.sort_order });
  }
  return toNavCalculators(inputs).map((calculator) => ({
    slug: calculator.slug,
    sortOrder: calculator.sortOrder,
  }));
}

async function fetchLoCalculatorPickRows(profileId: string) {
  const { supabase } = await import('@/lib/supabase/client');
  const { data, error } = await supabase
    .from('lo_profile_calculators')
    .select('calculator_slug, sort_order')
    .eq('profile_id', profileId)
    .order('sort_order', { ascending: true });
  return { data, error };
}

/** Calculators this profile shows, in saved order. RLS already hides unpublished profiles. */
export async function fetchLoCalculatorPicks(
  profileId: string,
  fetchRows: LoCalculatorPickFetcher = fetchLoCalculatorPickRows,
): Promise<LoPickInput[]> {
  const { data, error } = await fetchRows(profileId);
  if (error) throw new Error(error.message);
  return normalizeLoCalculatorPicks(data ?? []);
}

export function loadLoCalculatorPicks(profileId: string): Promise<LoPickInput[]> {
  return fetchLoCalculatorPicks(profileId);
}

/** Picks for an owner draft. Uses the signed-in client, not the anon publishable path. */
export async function loadOwnerDraftCalculatorPicks(profileId: string): Promise<LoPickInput[]> {
  const { getLoSessionUser } = await import('@/lib/supabase/server');
  const session = await getLoSessionUser();
  if (!session) return [];
  return fetchLoCalculatorPicks(profileId, async (id) => {
    const { data, error } = await session.supabase
      .from('lo_profile_calculators')
      .select('calculator_slug, sort_order')
      .eq('profile_id', id)
      .order('sort_order', { ascending: true });
    return { data, error };
  });
}
