'use client';

import { useEffect } from 'react';
import {
  EMBED_CONTENT_ROOT_SELECTOR,
  readEmbedContentHeight,
  relaxEmbedDocumentForContentHeight,
} from './measureEmbedHeight';

export const EMBED_RESIZE_SOURCE = 'dett-embed';

export function useEmbedResize(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    if (window.parent === window) return;

    const send = () => {
      relaxEmbedDocumentForContentHeight(document);
      const height = readEmbedContentHeight(document);
      if (height < 1) return;
      window.parent.postMessage({ source: EMBED_RESIZE_SOURCE, type: 'resize', height }, '*');
    };

    const observer = new ResizeObserver(() => send());
    const observed = new Set<Element>();
    const observe = (el: Element | null) => {
      if (!el || observed.has(el)) return;
      observed.add(el);
      observer.observe(el);
    };

    observe(document.body);

    let mutation: MutationObserver | null = null;
    const watchRoot = () => {
      const root = document.querySelector(EMBED_CONTENT_ROOT_SELECTOR);
      if (!root) return false;
      observe(root);
      return true;
    };

    if (!watchRoot()) {
      mutation = new MutationObserver(() => {
        if (!watchRoot()) return;
        mutation?.disconnect();
        mutation = null;
        send();
      });
      mutation.observe(document.body, { childList: true, subtree: true });
    }

    send();
    window.addEventListener('load', send);
    const interval = window.setInterval(send, 1000);
    const stopInterval = window.setTimeout(() => window.clearInterval(interval), 8000);

    return () => {
      observer.disconnect();
      mutation?.disconnect();
      window.removeEventListener('load', send);
      window.clearInterval(interval);
      window.clearTimeout(stopInterval);
    };
  }, [enabled]);
}
