import { describe, expect, it } from 'vitest';
import { loPageUrl, loPropertyPageUrl } from '../lib/lo/publicUrls';
import { qrCodePngDataUrl, qrCodeSvg, qrFileName, svgDataUrl } from '../lib/qr/qrCode';

describe('LO public URLs', () => {
  it('builds the LO page and property page URLs', () => {
    expect(loPageUrl('jane-doe')).toBe('https://dett.io/lo/jane-doe');
    expect(loPropertyPageUrl('jane-doe', '0b6f1c0e-1d2a-4c3b-9e8f-123456789abc')).toBe(
      'https://dett.io/lo/jane-doe/p/0b6f1c0e-1d2a-4c3b-9e8f-123456789abc',
    );
  });
});

describe('QR codes', () => {
  it('renders an SVG with the default black-on-white colors', async () => {
    const svg = await qrCodeSvg(loPageUrl('jane-doe'));
    expect(svg).toContain('<svg');
    expect(svg).toContain('#000000');
    expect(svg).toContain('#FFFFFF');
    expect(svgDataUrl(svg)).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  });

  it('renders a PNG data URL', async () => {
    const png = await qrCodePngDataUrl(loPageUrl('jane-doe'), { width: 256 });
    expect(png.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('gives different codes for different URLs', async () => {
    expect(await qrCodeSvg(loPageUrl('jane-doe'))).not.toBe(await qrCodeSvg(loPageUrl('john-roe')));
  });

  it('rejects empty text', async () => {
    await expect(qrCodeSvg('  ')).rejects.toThrow();
  });

  it('makes safe download file names', () => {
    expect(qrFileName('dett-jane-doe', 'png')).toBe('dett-jane-doe-qr.png');
    expect(qrFileName('  Jane & Realtor / 123 Main St ', 'svg')).toBe('jane-realtor-123-main-st-qr.svg');
    expect(qrFileName('***', 'png')).toBe('dett-qr.png');
  });
});
