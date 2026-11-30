import { getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { DETT_INK, onFillText, textOnWhite } from '../lib/theme/contrast';
import { DETT_PRIMARY, createDettTheme } from '../lib/theme/createDettTheme';

describe('brand contrast', () => {
  it('keeps white text on the default blue and on teal and plum', () => {
    expect(onFillText(DETT_PRIMARY)).toBe('#ffffff');
    expect(onFillText('#0F7C80')).toBe('#ffffff');
    expect(onFillText('#7A3E8E')).toBe('#ffffff');
    expect(textOnWhite(DETT_PRIMARY)).toBe(DETT_PRIMARY);
    expect(textOnWhite('#0F7C80')).toBe('#0F7C80');
    expect(textOnWhite('#7A3E8E')).toBe('#7A3E8E');
  });

  it('uses ink on a light gold fill and darkens gold text on white to 4.5:1', () => {
    expect(onFillText('#F2B705')).toBe(DETT_INK);

    const readable = textOnWhite('#F2B705');
    const ratio = getContrastRatio(readable, '#ffffff');
    expect(readable.toLowerCase()).not.toBe('#f2b705');
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeLessThan(6);
    expect(getContrastRatio(DETT_INK, '#F2B705')).toBeGreaterThan(getContrastRatio('#ffffff', '#F2B705'));
  });

  it('picks the better on-fill color even when both are close', () => {
    expect(onFillText('#888888')).toBe(DETT_INK);
    expect(onFillText('#777777')).toBe('#ffffff');
  });

  it('themes MUI primary from the contrast check without changing a passing brand color', () => {
    const theme = createDettTheme();
    expect(theme.palette.primary.main).toBe(DETT_PRIMARY);
    expect(theme.palette.primary.contrastText).toBe('#ffffff');
    expect(theme.palette.primary.onWhite).toBe(DETT_PRIMARY);

    const gold = createDettTheme({ primary: '#F2B705' });
    expect(gold.palette.primary.main).toBe('#F2B705');
    expect(gold.palette.primary.contrastText).toBe(DETT_INK);
    expect(getContrastRatio(gold.palette.primary.onWhite ?? '', '#ffffff')).toBeGreaterThanOrEqual(4.5);

    const outlined = gold.components?.MuiButton?.styleOverrides?.outlinedPrimary as { color?: string } | undefined;
    expect(outlined?.color).toBe(gold.palette.primary.onWhite);
  });
});
