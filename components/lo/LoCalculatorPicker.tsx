'use client';

import { Box } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { EditorCard, FieldHelp, FlowButton, editorColors } from '@/components/lo/editor/ui';
import { EMBED_CALCULATORS } from '@/lib/embed/catalog';
import { catalogCategories } from '@/lib/lo/calculatorNav';
import { moveCalculatorSlug, toggleCalculatorSlug } from '@/lib/lo/editor';
import { EXTRA_ALL_DOLLARS, EXTRA_EACH_DOLLARS, INCLUDED_CALCULATORS, extraCalculatorCount, type CalculatorAddon } from '@/lib/lo/editorPlan';
import { AFFORDABILITY_CALCULATOR_SLUG } from '@/lib/lo/profile';

const FILTERS = ['All', ...catalogCategories(), 'Selected'] as const;

export function LoCalculatorPicker({
  slugs,
  onChange,
  addon,
  onAddonChange,
}: {
  slugs: string[];
  onChange: (slugs: string[]) => void;
  addon: CalculatorAddon;
  onAddonChange: (addon: CalculatorAddon) => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof FILTERS)[number]>('All');
  const [pending, setPending] = useState<string | null>(null);
  const [pendingChoice, setPendingChoice] = useState<'each' | 'all' | 'swap'>('each');
  const [swapSlug, setSwapSlug] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const picked = new Set(slugs);
  const used = Math.min(INCLUDED_CALCULATORS, slugs.length);
  const extras = extraCalculatorCount(slugs.length);

  function addSlug(slug: string, nextAddon: CalculatorAddon) {
    const next = [...slugs, slug];
    const extra = extraCalculatorCount(next.length);
    if (nextAddon === 'each' && extra >= 3) {
      onAddonChange('all');
      setNote(`Switched to All extras, $${EXTRA_ALL_DOLLARS}/mo. That is less than ${extra} at $${EXTRA_EACH_DOLLARS} each. Swapping a pick is free.`);
    } else {
      onAddonChange(nextAddon);
      setNote(nextAddon === 'none' ? null : `This adds $${EXTRA_EACH_DOLLARS}/mo when the plan updates. Swapping a pick is free.`);
    }
    onChange(next);
    setSwapSlug(null);
    setPending(null);
  }

  function requestToggle(slug: string) {
    if (slug === AFFORDABILITY_CALCULATOR_SLUG) return;
    if (picked.has(slug)) {
      const next = toggleCalculatorSlug(slugs, slug);
      onChange(next);
      if (extraCalculatorCount(next.length) === 0 && addon === 'each') onAddonChange('none');
      return;
    }
    if (slugs.length < INCLUDED_CALCULATORS || addon === 'all' || addon === 'each') {
      addSlug(slug, addon === 'none' ? 'none' : addon);
      return;
    }
    setPending(slug);
    setPendingChoice('each');
    setNote(null);
  }

  function confirmPending() {
    if (!pending) return;
    if (pendingChoice === 'swap') {
      setSwapSlug(pending);
      setPending(null);
      setNote(null);
      return;
    }
    addSlug(pending, pendingChoice);
  }

  const pendingCalculator = EMBED_CALCULATORS.find((item) => item.slug === pending);

  if (pending && pendingCalculator) {
    return (
      <Box>
        <FlowButton kind="text" size="sm" type="button" onClick={() => setPending(null)} sx={{ mb: 1 }}>
          Back to calculators
        </FlowButton>
        <TypographyHeading>Add more calculators</TypographyHeading>
        <Box sx={{ color: editorColors.muted, mb: 2, maxWidth: 640 }}>
          Your plan includes {INCLUDED_CALCULATORS} calculators and all {INCLUDED_CALCULATORS} are in use. To add{' '}
          <b>{pendingCalculator.name}</b>, pick an option. At 3 extras the plan switches to All extras. Swapping a pick is free.
        </Box>
        <EditorCard title="Options" sub="Billed when you update the plan.">
          <Choice
            checked={pendingChoice === 'each'}
            title={`Add just ${pendingCalculator.shortName}`}
            detail="One extra calculator on your page. Add more later at $1/mo each."
            price={`$${EXTRA_EACH_DOLLARS}/mo`}
            onClick={() => setPendingChoice('each')}
          />
          <Choice
            checked={pendingChoice === 'all'}
            title="All extra calculators"
            detail={`Unlock all ${EMBED_CALCULATORS.length - INCLUDED_CALCULATORS} calculators beyond your ${INCLUDED_CALCULATORS}. Best value if you want 3 or more.`}
            price={`$${EXTRA_ALL_DOLLARS}/mo`}
            onClick={() => setPendingChoice('all')}
          />
          <Choice
            checked={pendingChoice === 'swap'}
            title="Swap instead"
            detail="Remove one of your current picks and add this one. No extra cost."
            price="$0"
            onClick={() => setPendingChoice('swap')}
          />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
            <FlowButton type="button" onClick={confirmPending}>
              {pendingChoice === 'swap'
                ? 'Choose one to remove'
                : pendingChoice === 'all'
                  ? 'Add All extras for $3/mo'
                  : `Add ${pendingCalculator.shortName} for $1/mo`}
            </FlowButton>
            <FlowButton kind="secondary" type="button" onClick={() => setPending(null)}>
              Cancel
            </FlowButton>
          </Box>
          <FieldHelp>Swapping a pick does not change the price. Saving more than four calculators needs the extras add-on once the subscription is active.</FieldHelp>
        </EditorCard>
      </Box>
    );
  }

  const needle = query.trim().toLowerCase();
  const visible = EMBED_CALCULATORS.filter((calculator) => {
    const inCategory =
      category === 'All' ||
      category === calculator.category ||
      (category === 'Selected' && picked.has(calculator.slug));
    if (!inCategory) return false;
    if (!needle) return true;
    return `${calculator.name} ${calculator.shortName} ${calculator.description}`.toLowerCase().includes(needle);
  }).sort((a, b) => Number(b.slug === AFFORDABILITY_CALCULATOR_SLUG) - Number(a.slug === AFFORDABILITY_CALCULATOR_SLUG));

  return (
    <Box>
      <TypographyHeading>Calculators</TypographyHeading>
      <Box sx={{ color: editorColors.muted, mb: 2, maxWidth: 680 }}>
        Pick the calculators borrowers see and their order. Your plan includes {INCLUDED_CALCULATORS}. Affordability always comes first.
        Results are estimates, not a loan offer or a commitment to lend.
      </Box>
      {note ? <NoteInline>{note}</NoteInline> : null}
      <EditorCard>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Box component="h2" sx={{ fontSize: 18, fontWeight: 700, m: 0 }}>
            Your tabs
          </Box>
          <Counter used={used} extras={extras} />
        </Box>
        <Box sx={{ color: editorColors.muted, fontSize: 14, mt: 0.75, mb: 1.5 }}>
          Drag the handle to reorder, or use Up and Down. Affordability stays first.
        </Box>
        <Box
          component="ol"
          sx={{ listStyle: 'none', p: 0, m: 0 }}
          onDragOver={(event) => event.preventDefault()}
        >
          {slugs.map((slug, index) => {
            const calculator = EMBED_CALCULATORS.find((item) => item.slug === slug);
            const locked = slug === AFFORDABILITY_CALCULATOR_SLUG;
            const name = calculator?.shortName ?? slug;
            return (
              <Box
                component="li"
                key={slug}
                draggable={!locked}
                onDragStart={() => setDragFrom(index)}
                onDrop={() => {
                  if (dragFrom == null || locked || dragFrom < 1 || index < 1) return;
                  const next = [...slugs];
                  const [item] = next.splice(dragFrom, 1);
                  next.splice(index, 0, item);
                  onChange(next);
                  setDragFrom(null);
                }}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.25,
                  bgcolor: '#fff',
                  border: `1px solid ${editorColors.line}`,
                  borderRadius: '10px',
                  px: 1.5,
                  py: 1.25,
                  mb: 1,
                }}
              >
                <Box sx={{ width: 28, textAlign: 'center', color: editorColors.muted }} aria-hidden>
                  {locked ? '🔒' : '⠿'}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ fontWeight: 600 }}>
                    {index + 1}. {name}
                    {locked ? ' (locked first)' : ''}
                  </Box>
                  {locked ? (
                    <Box sx={{ fontSize: 12.5, color: editorColors.muted }}>Always first and on by default</Box>
                  ) : index >= INCLUDED_CALCULATORS ? (
                    <Box sx={{ fontSize: 12.5, color: editorColors.muted }}>Extra calculator</Box>
                  ) : null}
                </Box>
                {locked ? null : (
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    <FlowButton kind="secondary" size="sm" type="button" aria-label={`Move ${name} up`} disabled={index <= 1} onClick={() => onChange(moveCalculatorSlug(slugs, slug, -1))}>
                      Up
                    </FlowButton>
                    <FlowButton kind="secondary" size="sm" type="button" aria-label={`Move ${name} down`} disabled={index === slugs.length - 1} onClick={() => onChange(moveCalculatorSlug(slugs, slug, 1))}>
                      Down
                    </FlowButton>
                    <FlowButton kind="secondary" size="sm" type="button" aria-label={`Remove ${name}`} onClick={() => requestToggle(slug)}>
                      Remove
                    </FlowButton>
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
        {swapSlug ? (
          <NoteInline>
            Remove one of your picks above, then add {EMBED_CALCULATORS.find((item) => item.slug === swapSlug)?.shortName ?? swapSlug} from the list.
          </NoteInline>
        ) : null}
      </EditorCard>

      <EditorCard title="All calculators" sub="The full Dett.io calculator catalog. Search or filter by category.">
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 220, display: 'flex', alignItems: 'center', border: `1px solid ${editorColors.line}`, borderRadius: '6px', px: 1.5, height: 44, bgcolor: '#fff' }}>
            <Box
              component="input"
              id="calculator-search"
              type="search"
              value={query}
              placeholder="Search 16 calculators"
              aria-label="Search calculators"
              onChange={(event) => setQuery(event.target.value)}
              sx={{ border: 0, outline: 0, flex: 1, height: 40, font: 'inherit', bgcolor: 'transparent', minWidth: 0 }}
            />
          </Box>
          <Counter used={used} extras={extras} />
        </Box>
        <Box role="group" aria-label="Filter by category" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
          {FILTERS.map((item) => {
            const count =
              item === 'All'
                ? EMBED_CALCULATORS.length
                : item === 'Selected'
                  ? slugs.length
                  : EMBED_CALCULATORS.filter((calculator) => calculator.category === item).length;
            const on = category === item;
            return (
              <Box
                component="button"
                type="button"
                key={item}
                aria-pressed={on}
                onClick={() => setCategory(item)}
                sx={{
                  border: `1px solid ${on ? editorColors.blue : editorColors.line}`,
                  bgcolor: on ? editorColors.blue : '#fff',
                  color: on ? '#fff' : editorColors.ink2,
                  borderRadius: '4px',
                  px: 1.5,
                  py: '5px',
                  fontWeight: 600,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  font: 'inherit',
                }}
              >
                {item} {count}
              </Box>
            );
          })}
        </Box>
        {visible.length === 0 ? <FieldHelp>No calculators match &quot;{query}&quot;.</FieldHelp> : null}
        {visible.map((calculator) => {
          const on = picked.has(calculator.slug);
          const locked = calculator.slug === AFFORDABILITY_CALCULATOR_SLUG;
          return (
            <Box key={calculator.slug} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25, borderTop: `1px solid ${editorColors.line}` }}>
              <Box
                component="button"
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={`${on ? 'Remove' : 'Add'} ${calculator.name}`}
                disabled={locked}
                onClick={() => requestToggle(calculator.slug)}
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: '3px',
                  border: `1.5px solid ${on ? editorColors.blue : '#B9C0CB'}`,
                  bgcolor: on ? editorColors.blue : '#fff',
                  color: '#fff',
                  cursor: locked ? 'not-allowed' : 'pointer',
                  flex: 'none',
                }}
              >
                {on ? '✓' : ''}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ fontWeight: 700, fontSize: 14.5 }}>
                  {calculator.name}
                  {locked ? ' (locked first)' : ''}
                </Box>
                <Box sx={{ fontSize: 13, color: editorColors.muted }}>{calculator.description}</Box>
              </Box>
              <Box sx={{ fontSize: 11.5, fontWeight: 600, color: '#434A56', bgcolor: '#EEF0F4', borderRadius: '4px', px: 1, py: '2px', display: { xs: 'none', sm: 'inline' } }}>
                {calculator.category}
              </Box>
            </Box>
          );
        })}
      </EditorCard>
    </Box>
  );
}

function TypographyHeading({ children }: { children: string }) {
  return (
    <Box component="h1" sx={{ fontSize: { xs: 23, sm: 28 }, fontWeight: 800, letterSpacing: '-0.02em', m: 0, mb: 0.5 }}>
      {children}
    </Box>
  );
}

function Counter({ used, extras }: { used: number; extras: number }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
      <Box sx={{ bgcolor: used >= INCLUDED_CALCULATORS ? editorColors.warnBg : editorColors.okBg, color: used >= INCLUDED_CALCULATORS ? editorColors.warn : editorColors.ok, borderRadius: '4px', px: 1.25, py: '2px', fontSize: 12.5, fontWeight: 700 }}>
        {used} of {INCLUDED_CALCULATORS} used
      </Box>
      {extras > 0 ? (
        <Box sx={{ bgcolor: '#EEF0F4', color: '#434A56', borderRadius: '4px', px: 1.25, py: '2px', fontSize: 12.5, fontWeight: 700 }}>
          +{extras} extra
        </Box>
      ) : null}
    </Box>
  );
}

function Choice({
  checked,
  title,
  detail,
  price,
  onClick,
}: {
  checked: boolean;
  title: string;
  detail: string;
  price: string;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      sx={{
        display: 'flex',
        gap: 1.5,
        width: '100%',
        textAlign: 'left',
        border: `1.5px solid ${checked ? editorColors.blue : editorColors.line}`,
        bgcolor: checked ? editorColors.blueTint : '#fff',
        borderRadius: '6px',
        p: '14px',
        mb: 1.25,
        cursor: 'pointer',
        font: 'inherit',
        color: 'inherit',
      }}
    >
      <Box sx={{ flex: 1 }}>
        <Box sx={{ fontWeight: 700 }}>{title}</Box>
        <Box sx={{ fontSize: 13, color: editorColors.muted }}>{detail}</Box>
      </Box>
      <Box sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{price}</Box>
    </Box>
  );
}

function NoteInline({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ bgcolor: editorColors.blueTint, color: '#0F3F7A', border: '1px solid #CFE0F6', borderRadius: '4px', p: '12px 14px', mb: 2, fontSize: 13.5 }}>
      {children}
    </Box>
  );
}
