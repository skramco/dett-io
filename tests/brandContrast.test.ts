import { getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { DETT_PRIMARY, createDettTheme } from '../lib/theme/createDettTheme';
import {
  BRAND_COLOR_FALLBACK,
  BRAND_INK,
  BRAND_WHITE,
  MIN_TEXT_CONTRAST,
  brandColorTokens,
  mixHex,
  parseBrandHex,
  readableTextOnWhite,
} from '../lib/theme/contrast';

function outlinedColor(primary?: string, mode?: 'light' | 'dark'): string | undefined {
  const theme = createDettTheme(primary ? { primary, mode } : { mode });
  const outlined = theme.components?.MuiButton?.styleOverrides?.outlined;
  if (!outlined || typeof outlined !== 'object' || !('color' in outlined)) return undefined;
  return typeof outlined.color === 'string' ? outlined.color : undefined;
}

describe('brand color contrast', () => {
  it('keeps the Dett blue fallback aligned with the theme primary', () => {
    expect(BRAND_COLOR_FALLBACK).toBe(DETT_PRIMARY);
  });

  it('uses white on teal and plum, and leaves those colors readable on white', () => {
    for (const hex of ['#0F7C80', '#7A3E8E']) {
      const tokens = brandColorTokens(hex);
      expect(tokens.on).toBe(BRAND_WHITE);
      expect(tokens.text).toBe(hex.toLowerCase());
      expect(getContrastRatio(tokens.text, BRAND_WHITE)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(getContrastRatio(tokens.on, tokens.color)).toBeGreaterThanOrEqual(
        getContrastRatio(BRAND_INK, tokens.color),
      );
    }
  });

  it('puts ink on gold and darkens gold text until it clears 4.5:1 on white', () => {
    const tokens = brandColorTokens('#F2B705');
    expect(tokens.on).toBe(BRAND_INK);
    expect(tokens.text).toBe('#8a6b0b');
    expect(tokens.text).not.toBe(tokens.color);
    expect(getContrastRatio(tokens.on, tokens.color)).toBeGreaterThan(getContrastRatio(BRAND_WHITE, tokens.color));
    expect(getContrastRatio(tokens.text, BRAND_WHITE)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(readableTextOnWhite('#f2b705')).toBe('#8a6b0b');
  });

  it('derives wash and strong stops from the brand color', () => {
    const tokens = brandColorTokens('#196bc0');
    expect(tokens.tint).toBe(mixHex(tokens.color, BRAND_WHITE, 0.92));
    expect(tokens.tint2).toBe(mixHex(tokens.color, BRAND_WHITE, 0.84));
    expect(tokens.strong).toBe(mixHex(tokens.color, BRAND_INK, 0.25));
  });

  it('falls back when the stored color is missing or not hex', () => {
    expect(parseBrandHex(null)).toBeNull();
    expect(parseBrandHex('gold')).toBeNull();
    expect(parseBrandHex('#fff')).toBe('#ffffff');
    expect(brandColorTokens(null).color).toBe(BRAND_COLOR_FALLBACK);
    expect(brandColorTokens('not-a-color').on).toBe(BRAND_WHITE);
  });
});

describe('createDettTheme contrast text', () => {
  it('keeps white contrast text and outlined buttons for the default primary', () => {
    const theme = createDettTheme();
    expect(theme.palette.primary.main).toBe(DETT_PRIMARY);
    expect(theme.palette.primary.contrastText).toBe('#ffffff');
    expect(theme.palette.brand.color).toBe(DETT_PRIMARY);
    expect(theme.palette.brand.text).toBe(DETT_PRIMARY);
    expect(outlinedColor()).toBeUndefined();
  });

  it('uses ink on a light gold fill and darkens gold label text on white', () => {
    const theme = createDettTheme({ primary: '#F2B705' });
    expect(theme.palette.primary.contrastText).toBe(BRAND_INK);
    expect(theme.palette.brand.text).toBe('#8a6b0b');
    expect(getContrastRatio(theme.palette.brand.text, '#ffffff')).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(outlinedColor('#F2B705')).toBe('#8a6b0b');
  });

  it('does not darken outlined labels in dark mode', () => {
    const theme = createDettTheme({ primary: '#F2B705', mode: 'dark' });
    expect(theme.palette.primary.contrastText).toBe(BRAND_INK);
    expect(outlinedColor('#F2B705', 'dark')).toBeUndefined();
  });
});
