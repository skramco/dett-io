'use client';

import { Box } from '@mui/material';
import { useState } from 'react';
import { editorColors } from '@/components/lo/editor/ui';
import { createLoBrowserClient } from '@/lib/supabase/browser';

export type LoNavSection = 'dashboard' | 'edit' | 'flyers' | 'admin';

const linkSx = (current: boolean) => ({
  display: 'inline-flex',
  alignItems: 'center',
  px: { xs: 1, sm: 1.5 },
  fontSize: 14.5,
  fontWeight: 600,
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  color: current ? editorColors.blue : editorColors.ink2,
  borderBottom: '2px solid',
  borderColor: current ? editorColors.blue : 'transparent',
  '&:hover': { color: editorColors.blue },
});

export function LoAccountNavBar({
  active,
  hasProfile,
  liveHref,
  admin,
  email,
}: {
  active: LoNavSection;
  hasProfile: boolean;
  liveHref: string | null;
  admin: boolean;
  email: string | null;
}) {
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const supabase = createLoBrowserClient();
    if (supabase) await supabase.auth.signOut();
    window.location.assign('/lo/start');
  }

  const links: Array<{ key: LoNavSection; label: string; href: string }> = [];
  if (hasProfile) {
    links.push(
      { key: 'dashboard', label: 'Dashboard', href: '/lo/dashboard' },
      { key: 'edit', label: 'Edit page', href: '/lo/edit' },
      { key: 'flyers', label: 'Flyers', href: '/lo/flyers' },
    );
  }
  if (admin) links.push({ key: 'admin', label: 'Admin', href: '/admin' });

  return (
    <Box
      component="nav"
      aria-label="Your account"
      data-testid="lo-account-nav"
      sx={{
        bgcolor: '#fff',
        borderBottom: `1px solid ${editorColors.line}`,
        display: 'flex',
        flexWrap: { xs: 'wrap', md: 'nowrap' },
        alignItems: 'center',
        columnGap: 2,
        minHeight: 52,
        px: { xs: '14px', sm: 3 },
        pt: { xs: 1, md: 0 },
      }}
    >
      <Box component="a" href="/" aria-label="Dett.io home" sx={{ display: 'flex', flexShrink: 0 }}>
        <Box component="img" src="/logo.png" alt="Dett.io" sx={{ height: 24, width: 'auto', display: 'block' }} />
      </Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'stretch',
          alignSelf: 'stretch',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          flex: { md: 1 },
          minWidth: 0,
          order: { xs: 3, md: 0 },
          width: { xs: '100%', md: 'auto' },
          height: { xs: 44, md: 52 },
          mx: { xs: -1, md: 0 },
        }}
      >
        {links.map((link) => (
          <Box
            key={link.key}
            component="a"
            href={link.href}
            aria-current={link.key === active ? 'page' : undefined}
            sx={linkSx(link.key === active)}
          >
            {link.label}
          </Box>
        ))}
        {liveHref ? (
          <Box component="a" href={liveHref} target="_blank" rel="noopener noreferrer" sx={linkSx(false)}>
            View my page ↗
          </Box>
        ) : null}
      </Box>
      {email ? (
        <Box
          sx={{ ml: 'auto', color: editorColors.muted, fontSize: 13, whiteSpace: 'nowrap', display: { xs: 'none', md: 'block' } }}
          title={email}
        >
          {email}
        </Box>
      ) : null}
      <Box
        component="button"
        type="button"
        onClick={() => void signOut()}
        disabled={signingOut}
        sx={{
          ml: 'auto',
          border: `1px solid ${editorColors.line}`,
          bgcolor: '#fff',
          color: editorColors.ink2,
          borderRadius: '6px',
          px: 1.5,
          py: 0.75,
          fontSize: 13.5,
          fontWeight: 600,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          flexShrink: 0,
          '&:hover': { borderColor: editorColors.blue, color: editorColors.blue },
        }}
      >
        {signingOut ? 'Signing out…' : 'Sign out'}
      </Box>
    </Box>
  );
}
