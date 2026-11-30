'use client';

import { Box, Container, Typography } from '@mui/material';

export function DraftPreviewBanner() {
  return (
    <Box role="status" sx={{ bgcolor: 'grey.100', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Container maxWidth="lg" sx={{ py: 1.25 }}>
        <Typography variant="body2">
          Draft preview. Only you can see this page. Visitors get a not-found page until it is published.
        </Typography>
      </Container>
    </Box>
  );
}
