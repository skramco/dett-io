'use client';
import { Box } from '@mui/material';
import { FieldHelp, editorColors } from '@/components/lo/editor/ui';
import { FLYER_GALLERY_PHOTOS, FLYER_PRINT_PHOTOS } from '@/lib/lo/flyer';
import {
  PHOTO_ROLE_LABELS,
  photoRoles,
  roleAvailable,
  setPhotoRole,
  type PhotoRole,
  type PrintPhotoChoice,
} from '@/lib/lo/flyerPhotoRoles';

const ROLES: PhotoRole[] = ['main', 'page1', 'page2', 'off'];

/**
 * Where each photo goes on the printed flyer: the main photo, one of the two
 * other page 1 spots, the page 2 gallery, or not printed. Used by the flyer
 * builder and by Edit flyer.
 */
export function PrintPhotoPicker({
  photos,
  value,
  onChange,
  extra,
}: {
  photos: string[];
  value: PrintPhotoChoice;
  onChange: (next: PrintPhotoChoice) => void;
  /** Buttons under each photo, such as Remove in the builder. */
  extra?: (photo: string, index: number) => React.ReactNode;
}) {
  const roles = photoRoles(photos, value);
  const count = (role: PhotoRole) => [...roles.values()].filter((r) => r === role).length;
  return (
    <Box>
      <FieldHelp>
        For each photo, pick where it prints: the main photo, one of the other {FLYER_PRINT_PHOTOS - 1} page 1 spots, or the page 2 gallery
        (up to {FLYER_GALLERY_PHOTOS}). Page 1: {count('main') + count('page1')} of {FLYER_PRINT_PHOTOS}.
        {value.printGallery ? ` Page 2: ${count('page2')} of ${FLYER_GALLERY_PHOTOS}.` : ''}
      </FieldHelp>
      <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', mt: 1.25 }}>
        {photos.map((photo, index) => {
          const role = roles.get(photo) ?? 'off';
          return (
            <Box key={photo} sx={{ width: 124 }} data-photo-role={role}>
              <Box sx={{ position: 'relative' }}>
                <Box
                  component="img"
                  src={photo}
                  alt={`Photo ${index + 1}`}
                  sx={{
                    width: 124,
                    height: 92,
                    objectFit: 'cover',
                    borderRadius: '6px',
                    display: 'block',
                    opacity: role === 'off' ? 0.55 : 1,
                    outline: role === 'main' ? `3px solid ${editorColors.blue}` : role === 'page1' ? `2px solid ${editorColors.blue}` : 'none',
                    outlineOffset: role === 'off' ? 0 : 1,
                  }}
                />
                {role !== 'off' ? (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 5,
                      left: 5,
                      fontSize: 11,
                      fontWeight: 700,
                      px: 0.75,
                      py: 0.25,
                      borderRadius: '4px',
                      bgcolor: role === 'page2' ? '#fff' : editorColors.blue,
                      color: role === 'page2' ? editorColors.blue : '#fff',
                    }}
                  >
                    {PHOTO_ROLE_LABELS[role]}
                  </Box>
                ) : null}
              </Box>
              <Box
                component="select"
                aria-label={`Where photo ${index + 1} prints`}
                value={role}
                onChange={(event: React.ChangeEvent<HTMLSelectElement>) => onChange(setPhotoRole(photos, value, photo, event.target.value as PhotoRole))}
                sx={{ width: '100%', mt: 0.75, height: 32, font: 'inherit', fontSize: 13, border: '1px solid #CDD2DB', borderRadius: '6px', px: 0.5, bgcolor: '#fff' }}
              >
                {ROLES.map((option) => (
                  <option key={option} value={option} disabled={!roleAvailable(photos, value, photo, option)}>
                    {PHOTO_ROLE_LABELS[option]}
                  </option>
                ))}
              </Box>
              {extra ? extra(photo, index) : null}
            </Box>
          );
        })}
      </Box>
      {photos.length > FLYER_PRINT_PHOTOS ? (
        <Box component="label" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 1.5, fontSize: 14, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={value.printGallery}
            onChange={(event) => onChange({ ...value, printGallery: event.target.checked })}
            style={{ marginTop: 3 }}
          />
          <span>
            Add a second printed page with a photo gallery
            <Box component="span" sx={{ display: 'block', fontSize: 12, color: editorColors.muted }}>
              Set photos to &quot;Page 2&quot; to choose them. If you don&apos;t pick any, it shows the first {FLYER_GALLERY_PHOTOS} that aren&apos;t on page 1.
            </Box>
          </span>
        </Box>
      ) : null}
    </Box>
  );
}
