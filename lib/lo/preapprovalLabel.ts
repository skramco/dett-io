/**
 * Text on the LO's apply button. The LO can change it (for example to
 * "Apply now"). Blank means the default. The page always says under the
 * button that it is not an approval or a commitment to lend.
 */
export const DEFAULT_PREAPPROVAL_LABEL = 'Get pre-approved';
export const PREAPPROVAL_LABEL_MAX = 30;

const ALLOWED = /^[A-Za-z0-9 '’&!.,?+-]+$/;
/** Wording that promises an outcome is not allowed on the button. */
const PROMISES = /guarantee|instant|you(?:'|’)?re approved|you are approved|pre-?approved now|no credit check|lowest rate|approval in/i;

export const PREAPPROVAL_LABEL_ERROR = `Use up to ${PREAPPROVAL_LABEL_MAX} letters, numbers and simple punctuation, with no promise of approval, rates or speed.`;

/** Parses LO input. Blank gives null (the default label). */
export function parsePreapprovalLabel(value: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === null || value === undefined) return { ok: true, value: null };
  if (typeof value !== 'string') return { ok: false, error: PREAPPROVAL_LABEL_ERROR };
  const label = value.replace(/\s+/g, ' ').trim();
  if (!label) return { ok: true, value: null };
  if (label.length > PREAPPROVAL_LABEL_MAX || !ALLOWED.test(label) || PROMISES.test(label)) {
    return { ok: false, error: PREAPPROVAL_LABEL_ERROR };
  }
  return { ok: true, value: label === DEFAULT_PREAPPROVAL_LABEL ? null : label };
}

/** The text to show. Falls back to the default for blank or invalid stored values. */
export function preapprovalLabel(stored: string | null | undefined): string {
  const parsed = parsePreapprovalLabel(stored ?? null);
  return parsed.ok && parsed.value ? parsed.value : DEFAULT_PREAPPROVAL_LABEL;
}
