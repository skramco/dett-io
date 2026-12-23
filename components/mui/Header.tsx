'use client';

import { useEffect, useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Container,
  Box,
  Stack,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Close,
  Calculate,
  MenuBook,
  Article,
  CompareArrows,
  Tune,
  Code,
  Login,
  AccountCircle,
} from '@mui/icons-material';
import Link from 'next/link';
import { createLoBrowserClient } from '@/lib/supabase/browser';

export function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const signedIn = useLoSignedIn();
  const account = signedIn
    ? { href: '/lo/dashboard', label: 'My dashboard', hint: 'Your page, flyers and plan' }
    : { href: '/lo/start', label: 'Log in', hint: 'Loan officer sign-in' };

  return (
    <>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', minHeight: { xs: 64, md: 72 } }}>
            {/* Logo */}
            <Link href="/" style={{ textDecoration: 'none' }}>
              <Box
                component="img"
                src="/logo.png"
                alt="dett.io"
                sx={{ height: { xs: 32, md: 36 }, display: 'block' }}
              />
            </Link>

            {/* Desktop Nav */}
            <Stack direction="row" spacing={1} alignItems="center" sx={{ display: { xs: 'none', md: 'flex' } }}>
              <Link href="/calculators" style={{ textDecoration: 'none' }}>
                <Button
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
                  }}
                >
                  Calculators
                </Button>
              </Link>
              <Link href="/scenario" style={{ textDecoration: 'none' }}>
                <Button
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
                  }}
                >
                  My scenario
                </Button>
              </Link>
              <Link href="/guides" style={{ textDecoration: 'none' }}>
                <Button
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
                  }}
                >
                  Guides
                </Button>
              </Link>
              <Link href="/compare" style={{ textDecoration: 'none' }}>
                <Button
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
                  }}
                >
                  Compare
                </Button>
              </Link>
              <Link href="/learn" style={{ textDecoration: 'none' }}>
                <Button
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
                  }}
                >
                  Learn
                </Button>
              </Link>
              <Link href="/embed" style={{ textDecoration: 'none' }}>
                <Button
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
                  }}
                >
                  Embed
                </Button>
              </Link>
              <Link href={account.href} style={{ textDecoration: 'none' }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={signedIn ? <AccountCircle /> : <Login />}
                  sx={{ ml: 1, fontWeight: 600, whiteSpace: 'nowrap' }}
                  data-testid="header-account-link"
                >
                  {account.label}
                </Button>
              </Link>
            </Stack>

            {/* Mobile Hamburger */}
            <IconButton
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { xs: 'flex', md: 'none' }, color: 'text.primary' }}
            >
              <MenuIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: { width: 280, borderTopLeftRadius: '12px', borderBottomLeftRadius: '12px'},
        }}
      >
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Menu
          </Typography>
          <IconButton onClick={() => setDrawerOpen(false)} size="small">
            <Close />
          </IconButton>
        </Box>
        <Divider />
        <List sx={{ px: 1, py: 2 }}>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/calculators"
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Calculate sx={{ color: 'primary.main' }} />
              </ListItemIcon>
              <ListItemText
                primary="Calculators"
                secondary="20 free mortgage tools"
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/scenario"
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Tune sx={{ color: 'primary.main' }} />
              </ListItemIcon>
              <ListItemText
                primary="My scenario"
                secondary="Pre-fill every calculator"
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/guides"
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Article sx={{ color: 'primary.main' }} />
              </ListItemIcon>
              <ListItemText
                primary="Guides"
                secondary="Salary, decision & cost guides"
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/compare"
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <CompareArrows sx={{ color: 'primary.main' }} />
              </ListItemIcon>
              <ListItemText
                primary="Compare"
                secondary="Side-by-side loan comparisons"
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/learn"
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <MenuBook sx={{ color: 'primary.main' }} />
              </ListItemIcon>
              <ListItemText
                primary="Learn"
                secondary="Debt basics & glossary"
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/embed"
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Code sx={{ color: 'primary.main' }} />
              </ListItemIcon>
              <ListItemText
                primary="Embed"
                secondary="Free calculators for your site"
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
        </List>
        <Divider />
        <List sx={{ px: 1, py: 2 }}>
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href={account.href}
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '6px' }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                {signedIn ? <AccountCircle sx={{ color: 'primary.main' }} /> : <Login sx={{ color: 'primary.main' }} />}
              </ListItemIcon>
              <ListItemText
                primary={account.label}
                secondary={account.hint}
                primaryTypographyProps={{ fontWeight: 600 }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
        </List>
      </Drawer>
    </>
  );
}

/** True once the browser has a loan officer session cookie. Reads the cookie only, no network call. */
function useLoSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const supabase = createLoBrowserClient();
    if (!supabase) return;
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSignedIn(Boolean(data.session));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return signedIn;
}
