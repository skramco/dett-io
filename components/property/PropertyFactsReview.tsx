'use client';

import { Box, Button, Container, Typography } from '@mui/material';
import { Footer } from '@/components/mui/Footer';
import { Header } from '@/components/mui/Header';
import { PropertyFactsRow } from '@/components/property/PropertyFactsRow';
import {
  PROPERTY_FACTS_ADDRESS_LABEL,
  PROPERTY_FACTS_EMPTY_MESSAGE,
  PROPERTY_FACTS_PAGE_INTRO,
  PROPERTY_FACTS_PAGE_TITLE,
  PROPERTY_FACTS_SUBMIT_LABEL,
  listPropertyFactItems,
  type PropertyFacts,
} from '@/lib/rentcast/facts';

/**
 * Review hook for the facts row until the property page exists.
 * Facts are loaded by the server page and passed in. This component does not fetch.
 */
export function PropertyFactsReview({
  address,
  facts,
}: {
  address: string;
  facts: PropertyFacts | null;
}) {
  const hasFacts = listPropertyFactItems(facts).length > 0;

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <Box component="main" sx={{ flex: 1 }}>
        <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 32, md: 40 } }}>
            {PROPERTY_FACTS_PAGE_TITLE}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 3, maxWidth: 640 }}>
            {PROPERTY_FACTS_PAGE_INTRO}
          </Typography>
          <Box
            component="form"
            method="get"
            action="/property-facts"
            sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <Box
              component="label"
              htmlFor="address"
              sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
            >
              {PROPERTY_FACTS_ADDRESS_LABEL}
            </Box>
            <Box
              component="input"
              id="address"
              name="address"
              defaultValue={address}
              placeholder="Street, City, State, Zip"
              aria-label={PROPERTY_FACTS_ADDRESS_LABEL}
              required
              maxLength={240}
              sx={{
                flex: '1 1 240px',
                px: 1.5,
                py: 1.25,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                font: 'inherit',
                color: 'text.primary',
                bgcolor: 'background.paper',
              }}
            />
            <Button type="submit" variant="contained">
              {PROPERTY_FACTS_SUBMIT_LABEL}
            </Button>
          </Box>
          {address.trim() && !hasFacts ? (
            <Typography color="text.secondary" sx={{ mt: 3 }}>
              {PROPERTY_FACTS_EMPTY_MESSAGE}
            </Typography>
          ) : null}
          <PropertyFactsRow facts={facts} />
        </Container>
      </Box>
      <Footer />
    </Box>
  );
}
