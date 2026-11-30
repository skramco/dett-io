'use client';

import { Box } from '@mui/material';
import type { LoNavGroup } from '@/lib/lo/calculatorNav';

export function LoCalculatorGroups({
  groups,
  activeSlug,
  idPrefix,
  itemRole,
  onSelect,
}: {
  groups: readonly LoNavGroup[];
  activeSlug: string;
  idPrefix: string;
  itemRole: 'menuitem' | 'button';
  onSelect: (slug: string) => void;
}) {
  return (
    <>
      {groups.map((group) => {
        const labelId = `${idPrefix}-group-${group.category}`;
        return (
          <Box key={group.category} role="group" aria-labelledby={labelId} data-lo-category={group.category}>
            <Box
              id={labelId}
              sx={{
                px: 2,
                pt: 1.5,
                pb: 0.5,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 0.4,
                color: 'text.secondary',
              }}
            >
              {group.category}
            </Box>
            {group.calculators.map((calculator) => {
              const selected = calculator.slug === activeSlug;
              return (
                <Box
                  key={calculator.slug}
                  component="button"
                  type="button"
                  role={itemRole === 'menuitem' ? 'menuitem' : undefined}
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => onSelect(calculator.slug)}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    width: '100%',
                    minHeight: 48,
                    px: 2,
                    py: 1.25,
                    border: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: selected ? 'action.selected' : 'transparent',
                    color: 'text.primary',
                    cursor: 'pointer',
                    textAlign: 'left',
                    font: 'inherit',
                    '&:hover': { bgcolor: selected ? 'action.selected' : 'action.hover' },
                    '&:focus-visible': {
                      outline: '3px solid #111827',
                      outlineOffset: -3,
                    },
                  }}
                >
                  <Box component="span" sx={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>
                    {calculator.name}
                  </Box>
                  <Box component="span" sx={{ mt: 0.25, color: 'text.secondary', fontSize: 13, lineHeight: 1.35 }}>
                    {calculator.description}
                  </Box>
                </Box>
              );
            })}
          </Box>
        );
      })}
    </>
  );
}
