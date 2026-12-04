'use client';

import { useEffect } from 'react';
import { QR_SOURCE_PARAM, QR_SOURCE_VALUE, type LoTrackedKind } from '@/lib/lo/analytics';

/** Sends one analytics event. Never throws and never blocks the page. */
export function sendLoEvent(payload: { slug: string; kind: LoTrackedKind; calculator?: string; pageId?: string }) {
  try {
    const source =
      new URLSearchParams(window.location.search).get(QR_SOURCE_PARAM) === QR_SOURCE_VALUE ? QR_SOURCE_VALUE : undefined;
    const body = JSON.stringify({ ...payload, source: payload.kind === 'calculator_open' ? undefined : source });
    if (navigator.sendBeacon?.('/api/lo/track', new Blob([body], { type: 'application/json' }))) return;
    void fetch('/api/lo/track', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics never breaks the page.
  }
}

/** Counts one view of a public LO page or flyer when it loads. */
export function LoPageBeacon({ slug, kind, pageId }: { slug: string; kind: 'page_view' | 'flyer_view'; pageId?: string }) {
  useEffect(() => {
    sendLoEvent({ slug, kind, pageId });
  }, [slug, kind, pageId]);
  return null;
}
