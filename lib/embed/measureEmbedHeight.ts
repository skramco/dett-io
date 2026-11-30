/** Marker on the embed calculator shell. Its box is the content, not the frame. */
export const EMBED_CONTENT_ROOT_SELECTOR = '[data-embed-root]';

export interface EmbedContentBox {
  offsetHeight: number;
  getBoundingClientRect(): { height: number };
}

export interface EmbedMeasureDocument {
  documentElement: { style: { overflow: string } };
  body: { style: { overflow: string } } | null;
  querySelector(selector: string): unknown;
}

export interface EmbedDocumentBox {
  style: { height: string; minHeight: string };
}

/**
 * html/body height follows the content. A percentage height, or a height
 * locked to the iframe viewport, makes scrollHeight unable to shrink.
 */
export function relaxEmbedDocumentForContentHeight(doc: {
  documentElement: EmbedDocumentBox;
  body: (EmbedDocumentBox & { style: { height: string; minHeight: string; margin: string } }) | null;
}): void {
  doc.documentElement.style.height = 'auto';
  doc.documentElement.style.minHeight = '0';
  if (!doc.body) return;
  doc.body.style.height = 'auto';
  doc.body.style.minHeight = '0';
  doc.body.style.margin = '0';
}

function asContentBox(node: unknown): EmbedContentBox | null {
  if (!node || typeof node !== 'object') return null;
  const box = node as EmbedContentBox;
  if (typeof box.offsetHeight !== 'number' || typeof box.getBoundingClientRect !== 'function') return null;
  return box;
}

/**
 * Height of the embed shell in CSS pixels.
 *
 * documentElement.scrollHeight is never smaller than the iframe viewport, so
 * max(body, documentElement) scrollHeight can only ratchet the frame taller.
 * This reads the content root instead, and it drops when that root shrinks.
 * Returns 0 until the shell has mounted so a loading state cannot publish a
 * viewport-relative height.
 */
export function measureEmbedContentHeight(doc: {
  querySelector(selector: string): unknown;
}): number {
  const root = asContentBox(doc.querySelector(EMBED_CONTENT_ROOT_SELECTOR));
  if (!root) return 0;
  const laidOut = Math.max(root.offsetHeight, root.getBoundingClientRect().height);
  if (!Number.isFinite(laidOut) || laidOut < 1) return 0;
  return Math.ceil(laidOut);
}

/**
 * Read the content height with overflow hidden so a vertical scrollbar cannot
 * narrow the shell and inflate the measurement. Overflow is restored so a
 * fixed-height iframe (the plain snippet) can still scroll.
 */
export function readEmbedContentHeight(doc: EmbedMeasureDocument): number {
  const htmlOverflow = doc.documentElement.style.overflow;
  const bodyOverflow = doc.body?.style.overflow;
  doc.documentElement.style.overflow = 'hidden';
  if (doc.body) doc.body.style.overflow = 'hidden';
  try {
    return measureEmbedContentHeight(doc);
  } finally {
    doc.documentElement.style.overflow = htmlOverflow;
    if (doc.body) doc.body.style.overflow = bodyOverflow ?? '';
  }
}
