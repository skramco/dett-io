import { getContrastRatio } from '@mui/material/styles';

/** Ink used for text on a light brand fill. */
export const DETT_INK = '#0B0D12';

const DETT_WHITE = '#ffffff';
const MIN_TEXT_CONTRAST = 4.5;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb | null {
  const normalized = hex.trim().replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((channel) => channel + channel)
          .join('')
      : normalized;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const value = parseInt(full, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbToHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function mixToward(hex: string, toward: string, amount: number): string {
  const from = hexToRgb(hex);
  const target = hexToRgb(toward);
  if (!from || !target) return hex;
  const channel = (start: number, end: number) => Math.round(start + (end - start) * amount);
  return rgbToHex({
    r: channel(from.r, target.r),
    g: channel(from.g, target.g),
    b: channel(from.b, target.b),
  });
}

function contrastAgainst(foreground: string, background: string): number | null {
  try {
    const ratio = getContrastRatio(foreground, background);
    return Number.isFinite(ratio) ? ratio : null;
  } catch {
    return null;
  }
}

/**
 * Text drawn on a brand-colored fill.
 * White or ink, whichever has the higher contrast. White wins a tie.
 */
export function onFillText(background: string): string {
  const whiteRatio = contrastAgainst(DETT_WHITE, background);
  const inkRatio = contrastAgainst(DETT_INK, background);
  if (whiteRatio == null || inkRatio == null) return DETT_WHITE;
  return inkRatio > whiteRatio ? DETT_INK : DETT_WHITE;
}

/**
 * Brand color used as text or a link on white.
 * The original color is kept when it already reaches 4.5:1.
 * Otherwise it is mixed toward ink in 5% steps until it does.
 */
export function textOnWhite(color: string): string {
  const current = contrastAgainst(color, DETT_WHITE);
  if (current == null) return color;
  if (current >= MIN_TEXT_CONTRAST) return color;
  if (!hexToRgb(color)) return color;

  for (let step = 1; step <= 20; step += 1) {
    const mixed = mixToward(color, DETT_INK, step * 0.05);
    const ratio = contrastAgainst(mixed, DETT_WHITE);
    if (ratio != null && ratio >= MIN_TEXT_CONTRAST) return mixed;
  }
  return DETT_INK;
}

/** `amount` is the share of the brand color over white (0.08 is the header wash). */
export function brandTint(color: string, amount = 0.08): string {
  const share = Math.min(1, Math.max(0, amount));
  return mixToward(color, DETT_WHITE, 1 - share);
}
