'use client';

import { Box, Button, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';
import { EMBED_CALCULATORS } from '@/lib/embed/catalog';
import { catalogCategories } from '@/lib/lo/calculatorNav';
import { moveCalculatorSlug, toggleCalculatorSlug } from '@/lib/lo/editor';
import { AFFORDABILITY_CALCULATOR_SLUG } from '@/lib/lo/profile';

export function LoCalculatorPicker({
  slugs,
  onChange,
}: {
  slugs: string[];
  onChange: (slugs: string[]) => void;
}) {
  const picked = new Set(slugs);

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="subtitle1" component="h2">
          Your calculators
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Affordability stays first. It cannot be removed. Other calculators can be turned on and reordered after it.
          Results are estimates, not a loan offer or a commitment to lend.
        </Typography>
      </Box>
      <Stack spacing={1} component="ol" sx={{ listStyle: 'none', pl: 0, m: 0 }}>
        {slugs.map((slug, index) => {
          const calculator = EMBED_CALCULATORS.find((item) => item.slug === slug);
          const locked = slug === AFFORDABILITY_CALCULATOR_SLUG;
          return (
            <Stack
              key={slug}
              component="li"
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
            >
              <Typography variant="body2">
                {index + 1}. {calculator?.shortName ?? slug}
                {locked ? ' (locked first)' : ''}
              </Typography>
              {locked ? null : (
                <Stack direction="row" spacing={1}>
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    aria-label={`Move ${calculator?.shortName ?? slug} up`}
                    disabled={index <= 1}
                    onClick={() => onChange(moveCalculatorSlug(slugs, slug, -1))}
                  >
                    Up
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    aria-label={`Move ${calculator?.shortName ?? slug} down`}
                    disabled={index === slugs.length - 1}
                    onClick={() => onChange(moveCalculatorSlug(slugs, slug, 1))}
                  >
                    Down
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="text"
                    aria-label={`Remove ${calculator?.shortName ?? slug}`}
                    onClick={() => onChange(toggleCalculatorSlug(slugs, slug))}
                  >
                    Remove
                  </Button>
                </Stack>
              )}
            </Stack>
          );
        })}
      </Stack>
      {catalogCategories().map((category) => {
        const calculators = EMBED_CALCULATORS.filter((item) => item.category === category);
        return (
          <Box key={category}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
              {category}
            </Typography>
            <Stack>
              {calculators.map((calculator) => {
                const locked = calculator.slug === AFFORDABILITY_CALCULATOR_SLUG;
                return (
                  <FormControlLabel
                    key={calculator.slug}
                    control={
                      <Checkbox
                        checked={picked.has(calculator.slug)}
                        disabled={locked}
                        onChange={() => onChange(toggleCalculatorSlug(slugs, calculator.slug))}
                      />
                    }
                    label={locked ? `${calculator.shortName} (locked first)` : calculator.shortName}
                  />
                );
              })}
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}
