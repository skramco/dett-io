import { FLYER_GALLERY_PHOTOS, FLYER_PRINT_PHOTOS, flyerGalleryPhotos, flyerPrintPhotos } from '@/lib/lo/flyer';

export type PhotoRole = 'main' | 'page1' | 'page2' | 'off';

export interface PrintPhotoChoice {
  printPhotos: string[];
  printGallery: boolean;
  galleryPhotos: string[];
}

export const PHOTO_ROLE_LABELS: Record<PhotoRole, string> = {
  main: 'Main photo',
  page1: 'Page 1',
  page2: 'Page 2',
  off: 'Not printed',
};

/** What each photo does on the printed flyer today, defaults included. */
export function photoRoles(photos: readonly string[], choice: PrintPhotoChoice): Map<string, PhotoRole> {
  const flyer = { photos: [...photos], ...choice };
  const page1 = flyerPrintPhotos(flyer);
  const page2 = new Set(flyerGalleryPhotos(flyer));
  const roles = new Map<string, PhotoRole>();
  for (const photo of photos) {
    roles.set(photo, page1[0] === photo ? 'main' : page1.includes(photo) ? 'page1' : page2.has(photo) ? 'page2' : 'off');
  }
  return roles;
}

/** Whether a role can be picked for this photo without bumping another photo off. */
export function roleAvailable(photos: readonly string[], choice: PrintPhotoChoice, photo: string, role: PhotoRole): boolean {
  const roles = photoRoles(photos, choice);
  const current = roles.get(photo);
  if (role === current || role === 'off' || role === 'main') return true;
  const count = (r: PhotoRole) => [...roles.values()].filter((v) => v === r).length;
  if (role === 'page1') return count('main') + count('page1') < FLYER_PRINT_PHOTOS;
  return count('page2') < FLYER_GALLERY_PHOTOS;
}

/**
 * Gives one photo a new role. A new main photo moves the old main into a
 * page 1 spot (the last page 1 photo drops off if all three are taken).
 * Picking page 2 turns the gallery on.
 */
export function setPhotoRole(photos: readonly string[], choice: PrintPhotoChoice, photo: string, role: PhotoRole): PrintPhotoChoice {
  const flyer = { photos: [...photos], ...choice };
  let page1 = flyerPrintPhotos(flyer).filter((p) => p !== photo);
  let page2 = (choice.printGallery ? flyerGalleryPhotos(flyer) : choice.galleryPhotos).filter((p) => p !== photo);
  if (role === 'main') page1 = [photo, ...page1].slice(0, FLYER_PRINT_PHOTOS);
  if (role === 'page1' && page1.length < FLYER_PRINT_PHOTOS) page1 = [...page1, photo];
  if (role === 'page2' && page2.length < FLYER_GALLERY_PHOTOS) page2 = [...page2, photo];
  page2 = page2.filter((p) => !page1.includes(p));
  return { printPhotos: page1, galleryPhotos: page2, printGallery: choice.printGallery || role === 'page2' };
}
