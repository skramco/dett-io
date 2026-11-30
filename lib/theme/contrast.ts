import { getContrastRatio } from '@mui/material/styles';

/** Ink used for text on a light brand fill. Matches the loan officer color spec. */
export const BRAND_INK = '#0B0D12';

export const BRAND_WHITE = '#ffffff';

/** Same blue as DETT_PRIMARY. Kept here so server code can fall back without the theme module. */
export const BRAND_COLOR_FALLBACK = '#196bc0';

/** WCAG AA minimum for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

const HEX = /^#([0-9a-f]{6})$/;

export interface BrandColorTokens {
  /** Normalized #rrggbb brand color. */
  color: string;
  /** White or ink, whichever contrasts better on `color`. */
  on: string;
  /** Brand color mixed toward ink until text on white reaches 4.5:1. */
  text: string;
  /** Brand color mixed 25% toward ink. */
  strong: string;
  /** 8% brand color over white. Header wash. */
  tint: string;
  /** 16% brand color over white. */
  tint2: string;
}

export function parseBrandHex(input: string | null | undefined): string | null {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(raw);
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((character) => character + character)
      .join('');
  }
  return `#${hex.toLowerCase()}`;
}

function rgbChannels(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex(channels: [number, number, number]): string {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/** Mix `from` toward `to`. Amount 0 returns `from`; amount 1 returns `to`. */
export function mixHex(from: string, toward: string, amount: number): string {
  const start = rgbChannels(from);
  const end = rgbChannels(toward);
  const mixed = start.map((channel, index) =>
    Math.round(channel + (end[index] - channel) * amount),
  ) as [number, number, number];
  return toHex(mixed);
}

function onFillText(background: string): string {
  const white = getContrastRatio(BRAND_WHITE, background);
  const ink = getContrastRatio(BRAND_INK, background);
  return white >= ink ? BRAND_WHITE : BRAND_INK;
}

/**
 * Darken a brand color toward ink in 5% steps until it is readable on white.
 * Colors that already clear 4.5:1 are returned unchanged.
 */
export function readableTextOnWhite(color: string): string {
  if (getContrastRatio(color, BRAND_WHITE) >= MIN_TEXT_CONTRAST) return color;
  let amount = 0;
  let current = color;
  while (amount < 1 && getContrastRatio(current, BRAND_WHITE) < MIN_TEXT_CONTRAST) {
    amount = Math.min(1, Math.round((amount + 0.05) * 100) / 100);
    current = mixHex(color, BRAND_INK, amount);
  }
  return current;
}

export function brandColorTokens(input: string | null | undefined): BrandColorTokens {
  const color = parseBrandHex(input) ?? BRAND_COLOR_FALLBACK;
  if (!HEX.test(color)) {
    throw new Error('Brand fallback color is not a 6-digit hex value.');
  }
  return {
    color,
    on: onFillText(color),
    text: readableTextOnWhite(color),
    strong: mixHex(color, BRAND_INK, 0.25),
    tint: mixHex(color, BRAND_WHITE, 0.92),
    tint2: mixHex(color, BRAND_WHITE, 0.84),
  };
}
