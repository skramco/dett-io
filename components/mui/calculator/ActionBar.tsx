'use client';

import { useState, useCallback } from 'react';
import { trackEvent } from '@/lib/analytics';
import { buildShareUrl } from '@/lib/share/calculatorState';
import { downloadCalculatorPdf } from '@/lib/share/writeCalculatorPdf';
import {
  Box,
  Stack,
  Button,
  IconButton,
  Tooltip,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';
import {
  Share,
  Email,
  PictureAsPdf,
  ContentCopy,
  Check,
  Close,
} from '@mui/icons-material';

export interface ActionBarProps {
  /** Calculator name for email subject and PDF title */
  calculatorName: string;
  /** Summary text from calculator result */
  summary: string;
  /** Details record from calculator result */
  details: Record<string, number | string>;
  /** Insights array from calculator result */
  insights: string[];
  /** Current calculator inputs to encode in share URL */
  inputs: Record<string, unknown>;
  /** Optional results container ref. Kept for compatibility; PDF export is data-driven. */
  resultsRef?: React.RefObject<HTMLElement | null>;
}

export function ActionBar({
  calculatorName,
  summary,
  details,
  insights,
  inputs,
}: ActionBarProps) {
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'success',
  });
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareURL, setShareURL] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const currentShareUrl = useCallback(() => {
    return buildShareUrl(
      window.location.origin,
      window.location.pathname,
      inputs,
      window.location.search,
      window.location.hash
    );
  }, [inputs]);

  // --- SHARE URL ---
  const handleShareURL = useCallback(async () => {
    const url = currentShareUrl();
    setShareURL(url);
    setShareDialogOpen(true);
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      trackEvent('calculator_link_shared', { calculator_slug: calculatorName });
      setSnackbar({ open: true, message: 'Link copied to clipboard!', severity: 'success' });
      setTimeout(() => setLinkCopied(false), 3000);
    } catch {
      setLinkCopied(false);
      setSnackbar({ open: true, message: 'Select the link and copy it manually.', severity: 'info' });
    }
  }, [calculatorName, currentShareUrl]);

  const handleCopyLink = useCallback(async () => {
    const url = shareURL || currentShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      trackEvent('calculator_link_shared', { calculator_slug: calculatorName });
      setSnackbar({ open: true, message: 'Link copied to clipboard!', severity: 'success' });
      setTimeout(() => setLinkCopied(false), 3000);
    } catch {
      setSnackbar({ open: true, message: 'Failed to copy. Select the link and copy manually.', severity: 'error' });
    }
  }, [calculatorName, currentShareUrl, shareURL]);

  // --- EMAIL RESULTS ---
  const handleEmailSend = useCallback(async () => {
    if (!emailAddress) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailAddress)) {
      setSnackbar({ open: true, message: 'Please enter a valid email address.', severity: 'error' });
      return;
    }

    setEmailSending(true);
    try {
      const response = await fetch('/api/send-results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailAddress,
          calculatorName,
          summary,
          details,
          insights,
          inputs,
          calculatorPath: window.location.pathname,
        }),
      });

      if (response.ok) {
        trackEvent('calculator_result_emailed', { calculator_slug: calculatorName });
        setSnackbar({ open: true, message: `Results sent to ${emailAddress}!`, severity: 'success' });
        setEmailDialogOpen(false);
        setEmailAddress('');
      } else {
        const data = await response.json();
        setSnackbar({ open: true, message: data.error || 'Failed to send email.', severity: 'error' });
      }
    } catch {
      setSnackbar({ open: true, message: 'Failed to send email. Please try again.', severity: 'error' });
    } finally {
      setEmailSending(false);
    }
  }, [emailAddress, calculatorName, summary, details, insights, inputs]);

  // --- PDF DOWNLOAD ---
  const handlePDFDownload = useCallback(async () => {
    setPdfGenerating(true);
    try {
      await downloadCalculatorPdf({
        calculatorName,
        summary,
        details,
        insights,
        inputs,
      });
      trackEvent('calculator_pdf_downloaded', { calculator_slug: calculatorName });
      setSnackbar({ open: true, message: 'PDF downloaded!', severity: 'success' });
    } catch (err) {
      console.error('PDF generation error:', err);
      setSnackbar({ open: true, message: 'Failed to generate PDF. Please try again.', severity: 'error' });
    } finally {
      setPdfGenerating(false);
    }
  }, [calculatorName, details, insights, inputs, summary]);

  return (
    <>
      {/* Action Bar */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: 1.5,
          py: 2,
          px: 3,
          borderRadius: '10px',
          bgcolor: 'grey.50',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Tooltip title={linkCopied ? 'Link copied!' : 'Copy shareable link'}>
          <Button
            variant="outlined"
            size="small"
            startIcon={linkCopied ? <Check /> : <Share />}
            onClick={handleShareURL}
            sx={{
              borderRadius: '6px',
              textTransform: 'none',
              fontWeight: 600,
              color: linkCopied ? 'success.main' : 'text.secondary',
              borderColor: linkCopied ? 'success.main' : 'divider',
              '&:hover': {
                borderColor: 'primary.main',
                color: 'primary.main',
                bgcolor: 'primary.50',
              },
            }}
          >
            {linkCopied ? 'Copied!' : 'Share'}
          </Button>
        </Tooltip>

        <Tooltip title="Email results to yourself">
          <Button
            variant="outlined"
            size="small"
            startIcon={<Email />}
            onClick={() => setEmailDialogOpen(true)}
            sx={{
              borderRadius: '6px',
              textTransform: 'none',
              fontWeight: 600,
              color: 'text.secondary',
              borderColor: 'divider',
              '&:hover': {
                borderColor: 'primary.main',
                color: 'primary.main',
                bgcolor: 'primary.50',
              },
            }}
          >
            Email
          </Button>
        </Tooltip>

        <Tooltip title="Download results as PDF">
          <Button
            variant="outlined"
            size="small"
            startIcon={pdfGenerating ? <CircularProgress size={16} /> : <PictureAsPdf />}
            onClick={handlePDFDownload}
            disabled={pdfGenerating}
            sx={{
              borderRadius: '6px',
              textTransform: 'none',
              fontWeight: 600,
              color: 'text.secondary',
              borderColor: 'divider',
              '&:hover': {
                borderColor: 'primary.main',
                color: 'primary.main',
                bgcolor: 'primary.50',
              },
            }}
          >
            {pdfGenerating ? 'Generating...' : 'PDF'}
          </Button>
        </Tooltip>
      </Box>

      {/* Share Dialog */}
      <Dialog
        open={shareDialogOpen}
        onClose={() => setShareDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '12px'} }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Share Your Results
            </Typography>
            <IconButton size="small" onClick={() => setShareDialogOpen(false)}>
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Anyone with this link will see the calculator pre-filled with your inputs.
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <TextField
              fullWidth
              value={shareURL}
              slotProps={{ input: { readOnly: true } }}
              onFocus={(e) => (e.target as HTMLInputElement).select()}
              variant="outlined"
              size="small"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px', fontFamily: 'monospace', fontSize: '0.85rem' } }}
            />
            <Tooltip title={linkCopied ? 'Copied!' : 'Copy link'}>
              <IconButton
                onClick={handleCopyLink}
                color={linkCopied ? 'success' : 'default'}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '6px'}}
              >
                {linkCopied ? <Check /> : <ContentCopy />}
              </IconButton>
            </Tooltip>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            variant="contained"
            onClick={handleCopyLink}
            startIcon={linkCopied ? <Check /> : <ContentCopy />}
            sx={{ textTransform: 'none', borderRadius: '6px', fontWeight: 600 }}
          >
            {linkCopied ? 'Copied!' : 'Copy Link'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Email Dialog */}
      <Dialog
        open={emailDialogOpen}
        onClose={() => setEmailDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '12px'} }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Email Your Results
            </Typography>
            <IconButton size="small" onClick={() => setEmailDialogOpen(false)}>
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            We&apos;ll send your {calculatorName} results to your inbox. No spam, no marketing — just your numbers.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Email Address"
            type="email"
            value={emailAddress}
            onChange={(e) => setEmailAddress(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleEmailSend()}
            placeholder="you@example.com"
            variant="outlined"
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px'} }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={() => setEmailDialogOpen(false)}
            sx={{ textTransform: 'none', borderRadius: '6px'}}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleEmailSend}
            disabled={emailSending || !emailAddress}
            startIcon={emailSending ? <CircularProgress size={16} color="inherit" /> : <Email />}
            sx={{ textTransform: 'none', borderRadius: '6px', fontWeight: 600 }}
          >
            {emailSending ? 'Sending...' : 'Send Results'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ borderRadius: '4px'}}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
