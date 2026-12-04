import { Box } from '@mui/material';

/** Pending authorization until Dett.io approves the NMLS ID by hand. The owner cannot set it. */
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
      {verified ? 'NMLS approved' : 'Pending authorization'}
    </Box>
  );
}
