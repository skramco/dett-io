'use client';

import { Box, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { FlowButton, editorColors } from '@/components/lo/editor/ui';
import { qrCodePngDataUrl, qrCodeSvg, qrFileName, svgDataUrl } from '@/lib/qr/qrCode';

function download(href: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Shows a QR code for a URL with PNG and SVG downloads.
 * Used for LO pages and reused for property flyer pages.
 */
export function QrCodePanel({
  url,
  fileBase,
  caption,
  size = 168,
}: {
  url: string;
  /** Base of the download file name, e.g. the LO slug. */
  fileBase: string;
  caption?: string;
  size?: number;
}) {
  const [svg, setSvg] = useState<{ url: string; markup: string } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    qrCodeSvg(url).then(
      (markup) => {
        if (active) setSvg({ url, markup });
      },
      () => {
        if (active) setFailed(url);
      },
    );
    return () => {
      active = false;
    };
  }, [url]);

  const markup = svg?.url === url ? svg.markup : null;
  const error = failed === url;

  async function downloadPng() {
    setBusy(true);
    try {
      download(await qrCodePngDataUrl(url), qrFileName(fileBase, 'png'));
    } catch {
      setFailed(url);
    } finally {
      setBusy(false);
    }
  }

  function downloadSvg() {
    if (!markup) return;
    const blobUrl = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
    download(blobUrl, qrFileName(fileBase, 'svg'));
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  }

  return (
    <Box sx={{ display: 'flex', gap: 2.5, alignItems: 'center', flexWrap: 'wrap' }}>
      <Box
        sx={{
          width: size,
          height: size,
          flex: 'none',
          border: `1px solid ${editorColors.line}`,
          borderRadius: '8px',
          bgcolor: '#fff',
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
        }}
      >
        {markup ? (
          <Box component="img" src={svgDataUrl(markup)} alt={`QR code for ${url}`} sx={{ width: '100%', height: '100%', display: 'block' }} />
        ) : (
          <Typography sx={{ fontSize: 13, color: editorColors.muted }}>{error ? 'QR unavailable' : 'Loading…'}</Typography>
        )}
      </Box>
      <Box sx={{ minWidth: 0, flex: '1 1 200px' }}>
        {caption ? <Typography sx={{ fontSize: 14.5, mb: 0.5 }}>{caption}</Typography> : null}
        <Typography sx={{ fontSize: 13, color: editorColors.muted, wordBreak: 'break-all', mb: 1.5 }}>{url}</Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <FlowButton kind="secondary" size="sm" type="button" disabled={!markup || busy} onClick={() => void downloadPng()}>
            Download PNG
          </FlowButton>
          <FlowButton kind="secondary" size="sm" type="button" disabled={!markup} onClick={downloadSvg}>
            Download SVG
          </FlowButton>
        </Box>
        {error ? (
          <Typography sx={{ fontSize: 13, color: editorColors.bad, mt: 1 }}>The QR code did not generate. Reload and try again.</Typography>
        ) : null}
      </Box>
    </Box>
  );
}
