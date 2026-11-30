import { Box } from '@mui/material';

/** Pending until an admin sets nmls_manually_verified. The owner cannot change it. */
export function NmlsVerifyBadge({ verified }: { verified: boolean }) {
  return (
    <Box
      component="p"
      role="status"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        m: 0,
        px: 1.25,
        py: 0.5,
        borderRadius: '4px',
        fontWeight: 700,
        fontSize: 14,
        bgcolor: verified ? '#E7F6EC' : '#FFF4D6',
        color: verified ? '#146C2E' : '#7A5A00',
      }}
    >
      {verified ? 'NMLS verified' : 'NMLS pending review'}
    </Box>
  );
}
