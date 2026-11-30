'use client';

import { Box } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlowButton, editorColors } from '@/components/lo/editor/ui';
import { LO_PREVIEW_READY, type LoPreviewFrameMessage } from '@/lib/lo/previewFrame';

const DESKTOP_WIDTH = 1200;
const DESKTOP_HEIGHT = 780;

export function LoLivePreview({
  message,
  mode,
  onMode,
  label = 'Live preview',
}: {
  message: LoPreviewFrameMessage;
  mode: 'desktop' | 'mobile';
  onMode: (mode: 'desktop' | 'mobile') => void;
  label?: string;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.33);
  const payload = JSON.stringify(message);
  const post = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage(JSON.parse(payload) as LoPreviewFrameMessage, window.location.origin);
  }, [payload]);

  useEffect(() => {
    post();
  }, [post]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type !== LO_PREVIEW_READY) return;
      post();
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [post]);

  useEffect(() => {
    if (mode !== 'desktop') return;
    const node = deskRef.current;
    if (!node) return;
    const measure = () => setScale(Math.min(1, node.clientWidth / DESKTOP_WIDTH));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [mode]);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1.25, flexWrap: 'wrap' }}>
        <Box component="b" sx={{ color: editorColors.ink, fontSize: 13 }}>
          {label}
        </Box>
        <Box sx={{ display: 'inline-flex', bgcolor: '#EEF0F4', borderRadius: '6px', p: '4px', gap: '4px' }} role="group" aria-label="Preview size">
          <FlowButton kind="text" size="sm" aria-pressed={mode === 'desktop'} onClick={() => onMode('desktop')} sx={{ borderRadius: '4px', bgcolor: mode === 'desktop' ? '#fff' : 'transparent', color: mode === 'desktop' ? editorColors.blue : editorColors.muted, boxShadow: mode === 'desktop' ? '0 1px 3px rgba(11,13,18,.08)' : 'none' }}>
            Desktop
          </FlowButton>
          <FlowButton kind="text" size="sm" aria-pressed={mode === 'mobile'} onClick={() => onMode('mobile')} sx={{ borderRadius: '4px', bgcolor: mode === 'mobile' ? '#fff' : 'transparent', color: mode === 'mobile' ? editorColors.blue : editorColors.muted, boxShadow: mode === 'mobile' ? '0 1px 3px rgba(11,13,18,.08)' : 'none' }}>
            Mobile
          </FlowButton>
        </Box>
      </Box>
      <Box sx={{ bgcolor: '#E9ECF2', borderRadius: '12px', p: 2, overflow: 'hidden' }}>
        {mode === 'mobile' ? (
          <Box
            sx={{
              width: 390,
              maxWidth: '100%',
              height: 700,
              mx: 'auto',
              border: '10px solid #151821',
              borderRadius: '44px',
              overflow: 'hidden',
              bgcolor: '#fff',
              boxSizing: 'content-box',
            }}
          >
            <Box
              component="iframe"
              ref={frameRef}
              src="/lo/preview-frame"
              title="Mobile preview of your page"
              onLoad={post}
              sx={{ width: '100%', height: '100%', border: 0, display: 'block', bgcolor: '#fff' }}
            />
          </Box>
        ) : (
          <Box ref={deskRef}>
            <Box sx={{ height: DESKTOP_HEIGHT * scale, overflow: 'hidden', borderRadius: '4px', bgcolor: '#fff', boxShadow: '0 8px 24px rgba(11,13,18,.08)' }}>
              <Box
                component="iframe"
                ref={frameRef}
                src="/lo/preview-frame"
                title="Desktop preview of your page"
                onLoad={post}
                sx={{
                  width: DESKTOP_WIDTH,
                  height: DESKTOP_HEIGHT,
                  border: 0,
                  display: 'block',
                  bgcolor: '#fff',
                  transform: `scale(${scale})`,
                  transformOrigin: '0 0',
                }}
              />
            </Box>
          </Box>
        )}
      </Box>
      {mode === 'desktop' ? (
        <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 1 }}>Scaled desktop view. Updates as you type.</Box>
      ) : (
        <Box sx={{ color: editorColors.muted, fontSize: 12.5, mt: 1 }}>Phone width 390. Updates as you type.</Box>
      )}
    </Box>
  );
}
