'use client';

import { useEffect, useState } from 'react';
import { LoPageView } from '@/components/lo/LoPageView';
import { editorColors } from '@/components/lo/editor/ui';
import { isPreviewFrameMessage, LO_PREVIEW_MESSAGE, LO_PREVIEW_READY, type LoPreviewFrameMessage } from '@/lib/lo/previewFrame';

export function PreviewFrame() {
  const [message, setMessage] = useState<LoPreviewFrameMessage | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.source !== window.parent) return;
      if (!isPreviewFrameMessage(event.data)) return;
      setMessage(event.data);
    }
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: LO_PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!message || message.type !== LO_PREVIEW_MESSAGE) {
    return <p style={{ margin: 0, padding: 16, color: editorColors.muted }}>Live preview updates as you type.</p>;
  }

  return (
    <LoPageView
      profile={message.profile}
      picks={message.picks}
      slug={message.slug}
      preview={message.showDraftBanner}
      editorHint
    />
  );
}
