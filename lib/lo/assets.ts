export const LO_ASSETS_BUCKET = 'lo-assets';
export const LO_ASSET_MAX_BYTES = 5 * 1024 * 1024;
export const LO_ASSET_KINDS = ['photo', 'logo'] as const;

export type LoAssetKind = (typeof LO_ASSET_KINDS)[number];

export function isLoAssetKind(value: unknown): value is LoAssetKind {
  return value === 'photo' || value === 'logo';
}

export function sniffImageType(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function extensionForImage(type: 'image/jpeg' | 'image/png' | 'image/webp'): 'jpg' | 'png' | 'webp' {
  if (type === 'image/jpeg') return 'jpg';
  if (type === 'image/png') return 'png';
  return 'webp';
}

/** Object key owned by one profile. The caller supplies the id; the path never comes from the browser. */
export function loAssetObjectPath(profileId: string, kind: LoAssetKind, id: string, extension: string): string {
  return `${profileId}/${kind}/${id}.${extension}`;
}

export function loAssetColumn(kind: LoAssetKind): 'photo_url' | 'logo_url' {
  return kind === 'photo' ? 'photo_url' : 'logo_url';
}
