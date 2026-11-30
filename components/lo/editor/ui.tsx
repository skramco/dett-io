'use client';

import { Box, Button, Typography, type ButtonProps, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

export const editorColors = {
  ink: '#0B0D12',
  ink2: '#232326',
  muted: '#5A616C',
  line: '#E6E8EE',
  bg: '#F6F7F9',
  blue: '#1460B7',
  blueA: '#0752AB',
  blueB: '#206EC2',
  blueTint: '#EAF2FB',
  ok: '#0E7A43',
  okBg: '#E6F5EC',
  warn: '#8A5A00',
  warnBg: '#FFF4D6',
  warnLine: '#F1DDA0',
  bad: '#B3261E',
  badBg: '#FDECEA',
};

export function SampleTag({ children = 'SAMPLE · NOT FINAL' }: { children?: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        bgcolor: '#FFF1C2',
        color: '#7A5A00',
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.04em',
        borderRadius: '4px',
        px: '5px',
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        verticalAlign: 'middle',
      }}
    >
      {children}
    </Box>
  );
}

export function EditorCard({
  title,
  sub,
  children,
  sx,
}: {
  title?: string;
  sub?: string;
  children: ReactNode;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      sx={{
        bgcolor: '#fff',
        border: `1px solid ${editorColors.line}`,
        borderRadius: '22px',
        p: { xs: 2.25, sm: 3 },
        mb: 2.5,
        boxShadow: '0 1px 3px rgba(11,13,18,.08)',
        ...((sx as object) ?? {}),
      }}
    >
      {title ? (
        <Typography component="h2" sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.01em', m: 0 }}>
          {title}
        </Typography>
      ) : null}
      {sub ? (
        <Typography sx={{ color: editorColors.muted, fontSize: 14, mt: 0.5, mb: 2.25 }}>{sub}</Typography>
      ) : title ? (
        <Box sx={{ mb: 2 }} />
      ) : null}
      {children}
    </Box>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <Box
      component="label"
      htmlFor={htmlFor}
      sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', fontWeight: 600, fontSize: 14, mb: '6px' }}
    >
      {children}
    </Box>
  );
}

export function FieldHelp({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <Box id={id} sx={{ color: editorColors.muted, fontSize: 12.5, mt: '6px' }}>
      {children}
    </Box>
  );
}

export const editorInputSx = {
  width: '100%',
  height: 46,
  border: '1px solid #CDD2DB',
  borderRadius: '12px',
  px: '14px',
  bgcolor: '#fff',
  color: editorColors.ink,
  font: 'inherit',
  fontSize: 15,
  boxSizing: 'border-box',
  '&:hover': { borderColor: '#A9B1BE' },
  '&:focus': { outline: '3px solid #BBD5F5', borderColor: editorColors.blue },
} as const;

export function flowButtonSx(kind: 'primary' | 'secondary' | 'text', size: 'md' | 'sm' = 'md'): SxProps<Theme> {
  return {
    height: size === 'sm' ? 36 : 44,
    px: size === 'sm' ? 1.5 : 2.25,
    borderRadius: '12px',
    fontWeight: 600,
    fontSize: size === 'sm' ? 14 : 15,
    textTransform: 'none',
    boxShadow: 'none',
    ...(kind === 'primary'
      ? {
          background: `linear-gradient(180deg, ${editorColors.blueB}, ${editorColors.blueA})`,
          color: '#fff',
          '&:hover': { background: `linear-gradient(180deg, ${editorColors.blueB}, ${editorColors.blueA})`, filter: 'brightness(0.94)', boxShadow: 'none' },
        }
      : kind === 'secondary'
        ? {
            bgcolor: '#fff',
            color: editorColors.blue,
            border: '1px solid #C9D9EE',
            '&:hover': { bgcolor: editorColors.blueTint, borderColor: '#C9D9EE', boxShadow: 'none' },
          }
        : {
            color: editorColors.blue,
            '&:hover': { bgcolor: editorColors.blueTint },
          }),
    '&.Mui-disabled': { opacity: 0.45 },
  };
}

export function FlowButton({
  kind = 'primary',
  size = 'md',
  sx,
  ...props
}: Omit<ButtonProps, 'size' | 'variant'> & {
  kind?: 'primary' | 'secondary' | 'text';
  size?: 'md' | 'sm';
  target?: string;
  rel?: string;
}) {
  return (
    <Button
      variant={kind === 'text' ? 'text' : kind === 'secondary' ? 'outlined' : 'contained'}
      disableElevation
      sx={{ ...flowButtonSx(kind, size), ...(sx as object) }}
      {...props}
    />
  );
}

export function Note({ tone, children }: { tone: 'info' | 'warn' | 'ok'; children: ReactNode }) {
  const palette =
    tone === 'warn'
      ? { bg: editorColors.warnBg, color: '#5C4400', border: editorColors.warnLine }
      : tone === 'ok'
        ? { bg: editorColors.okBg, color: '#0A5C33', border: '#BCE3CC' }
        : { bg: editorColors.blueTint, color: '#0F3F7A', border: '#CFE0F6' };
  return (
    <Box sx={{ display: 'flex', gap: 1.25, borderRadius: '12px', p: '12px 14px', fontSize: 13.5, mt: 1.5, bgcolor: palette.bg, color: palette.color, border: `1px solid ${palette.border}` }}>
      <span>{children}</span>
    </Box>
  );
}

export function LoLegalLine() {
  return (
    <Box component="p" sx={{ textAlign: 'center', color: editorColors.muted, fontSize: 12.5, py: 2.25, px: 2, mb: 0 }}>
      Dett.io is a DBA of Knowe LLC and is not a lender.
    </Box>
  );
}
