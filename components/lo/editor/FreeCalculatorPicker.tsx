'use client';

import { Box } from '@mui/material';
import { EditorCard, FlowButton, Note, editorColors } from '@/components/lo/editor/ui';
import { EMBED_CALCULATORS } from '@/lib/embed/catalog';
import { UPGRADE_PROMPTS } from '@/lib/lo/tier';

/** Free plan: pick exactly one of the 16 calculators. Change it any time. */
export function FreeCalculatorPicker({
  value,
  onChange,
  onUpgrade,
}: {
  value: string;
  onChange: (slug: string) => void;
  onUpgrade: () => void;
}) {
  return (
    <Box>
      <Box sx={{ mb: 2.5 }}>
        <Box component="h1" sx={{ fontSize: { xs: 23, sm: 28 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0 }}>
          Your calculator
        </Box>
        <Box sx={{ color: editorColors.muted, mt: 0.5, maxWidth: 640 }}>
          The free plan shows one calculator. Pick the one your borrowers need most. You must pick one to publish, and you can change it later.
        </Box>
      </Box>
      <EditorCard title="Pick 1 of 16" sub="Borrowers see only this calculator on your page.">
        <Box role="radiogroup" aria-label="Calculator on your page" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
          {EMBED_CALCULATORS.map((calculator) => {
            const checked = calculator.slug === value;
            return (
              <Box
                key={calculator.slug}
                component="button"
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => onChange(calculator.slug)}
                sx={{
                  textAlign: 'left',
                  font: 'inherit',
                  color: 'inherit',
                  cursor: 'pointer',
                  border: `1.5px solid ${checked ? editorColors.blue : editorColors.line}`,
                  bgcolor: checked ? editorColors.blueTint : '#fff',
                  borderRadius: '6px',
                  p: '12px 14px',
                  fontWeight: checked ? 700 : 500,
                }}
              >
                {calculator.name}
              </Box>
            );
          })}
        </Box>
      </EditorCard>
      {value ? null : <Note tone="warn">Pick one calculator. Your page cannot publish without one.</Note>}
      <Note tone="info">{UPGRADE_PROMPTS.extra_calculators}</Note>
      <FlowButton kind="secondary" size="sm" type="button" onClick={onUpgrade}>
        See the Solo Originator plan
      </FlowButton>
    </Box>
  );
}
