import QRCode from 'qrcode';

/**
 * QR code helpers shared by LO pages and co-branded property flyers.
 * Black on white with a quiet zone keeps codes scannable when printed.
 */

export const QR_DARK = '#000000';
export const QR_LIGHT = '#FFFFFF';
/** Pixel width of a downloaded PNG. Large enough to print at 3+ inches. */
export const QR_PNG_WIDTH = 1024;

export type QrOptions = {
  /** Module color. Keep it dark for reliable scanning. */
  dark?: string;
  /** Background color. Use a light color; "#0000" gives a transparent PNG. */
  light?: string;
  /** Quiet zone in modules. Scanners expect at least 4. */
  margin?: number;
};

function renderOptions(options: QrOptions = {}) {
  return {
    errorCorrectionLevel: 'M' as const,
    margin: options.margin ?? 4,
    color: { dark: options.dark ?? QR_DARK, light: options.light ?? QR_LIGHT },
  };
}

function assertQrText(text: string): void {
  if (!text.trim()) throw new Error('QR code text is empty.');
}

/** Scalable SVG markup for print and design tools. */
export async function qrCodeSvg(text: string, options?: QrOptions): Promise<string> {
  assertQrText(text);
  return QRCode.toString(text, { ...renderOptions(options), type: 'svg' });
}

/** PNG as a data URL, for previews and downloads. */
export async function qrCodePngDataUrl(text: string, options?: QrOptions & { width?: number }): Promise<string> {
  assertQrText(text);
  return QRCode.toDataURL(text, { ...renderOptions(options), type: 'image/png', width: options?.width ?? QR_PNG_WIDTH });
}

/** Data URL for an SVG string, usable as an <img> src. */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** A safe download file name such as "dett-jane-doe-qr.png". */
export function qrFileName(base: string, extension: 'png' | 'svg'): string {
  const safe = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${safe || 'dett'}-qr.${extension}`;
}
