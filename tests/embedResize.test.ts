import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { iframeSnippet, appearanceFromSearch } from '../lib/embed/options';
import {
  EMBED_CONTENT_ROOT_SELECTOR,
  measureEmbedContentHeight,
  readEmbedContentHeight,
  relaxEmbedDocumentForContentHeight,
} from '../lib/embed/measureEmbedHeight';

const read = (rel: string) => readFileSync(resolve(__dirname, '..', rel), 'utf8');

function box(height: number) {
  return {
    offsetHeight: Math.floor(height),
    getBoundingClientRect: () => ({ height }),
  };
}

describe('embed content height (ENG-622)', () => {
  it('uses the content root and ignores a taller viewport scrollHeight', () => {
    const doc = {
      documentElement: { scrollHeight: 2400, clientHeight: 2400 },
      body: { scrollHeight: 2400 },
      querySelector: (selector: string) => (selector === EMBED_CONTENT_ROOT_SELECTOR ? box(1320.4) : null),
    };
    expect(measureEmbedContentHeight(doc)).toBe(1321);
  });

  it('shrinks when the content root shrinks', () => {
    let height = 1800;
    const doc = {
      querySelector: () => box(height),
    };
    expect(measureEmbedContentHeight(doc)).toBe(1800);
    height = 1100.2;
    expect(measureEmbedContentHeight(doc)).toBe(1101);
  });

  it('publishes nothing until the embed shell is mounted', () => {
    expect(measureEmbedContentHeight({ querySelector: () => null })).toBe(0);
    expect(
      measureEmbedContentHeight({
        querySelector: () => ({ offsetHeight: 0, getBoundingClientRect: () => ({ height: 0 }) }),
      })
    ).toBe(0);
  });

  it('measures without a scrollbar, then restores overflow so a fixed iframe can scroll', () => {
    const html = { style: { overflow: '' } };
    const body = { style: { overflow: 'auto' } };
    let overflowDuringRead = '';
    const doc = {
      documentElement: html,
      body,
      querySelector: () => ({
        offsetHeight: 800,
        getBoundingClientRect: () => {
          overflowDuringRead = html.style.overflow;
          return { height: 800 };
        },
      }),
    };
    expect(readEmbedContentHeight(doc)).toBe(800);
    expect(overflowDuringRead).toBe('hidden');
    expect(html.style.overflow).toBe('');
    expect(body.style.overflow).toBe('auto');
  });

  it('lets html and body shrink to the content', () => {
    const doc = {
      documentElement: { style: { height: '100%', minHeight: '100%' } },
      body: { style: { height: '100%', minHeight: '100%', margin: '8px' } },
    };
    relaxEmbedDocumentForContentHeight(doc);
    expect(doc.documentElement.style).toMatchObject({ height: 'auto', minHeight: '0' });
    expect(doc.body.style).toMatchObject({ height: 'auto', minHeight: '0', margin: '0' });
  });

  it('does not size the frame from scrollHeight', () => {
    const src = read('lib/embed/useEmbedResize.ts');
    expect(src).not.toContain('scrollHeight');
    expect(src).toContain('readEmbedContentHeight');
    expect(read('app/embed/[slug]/layout.tsx')).toContain('height: auto !important');
    expect(read('app/embed/[slug]/layout.tsx')).toContain('min-height: 0 !important');
  });
});

describe('embed sticky result bar (ENG-622)', () => {
  it('does not render the fixed bar inside an embed', () => {
    const bar = read('components/mui/calculator/StickyResultBar.tsx');
    expect(bar).toContain('useIsEmbed');
    expect(bar).toContain('if (!isClient || isEmbed) return null');
    expect(bar).toContain("display: { xs: 'flex', sm: 'none' }");
  });

  it('marks only the embed shell as the measured root', () => {
    const layout = read('components/mui/CalculatorLayout.tsx');
    const embedAt = layout.indexOf("if (layoutMode === 'embed')");
    const loAt = layout.indexOf("if (layoutMode === 'lo')");
    const siteAt = layout.indexOf('Standard (non-embed) layout');
    const embedSection = layout.slice(embedAt, loAt);
    expect(embedSection).toContain('data-embed-root');
    expect(embedSection).not.toContain("minHeight: '100%'");
    expect(embedSection).toContain('<Box component="main">');
    expect(embedSection).not.toContain('<Box component="main" sx={{ flex: 1 }}>');
    expect(layout.slice(loAt, siteAt)).not.toContain('data-embed-root');
    expect(layout.slice(siteAt)).not.toContain('data-embed-root');
    expect(layout.slice(siteAt)).toContain('flex: 1');
  });
});

describe('plain embed iframe height', () => {
  it('keeps the script-free snippet at a fixed 700px window', () => {
    const snippet = iframeSnippet(
      'https://dett.io/embed/mortgage-cost',
      'True Monthly Mortgage Cost',
      { ...appearanceFromSearch(''), height: 700 }
    );
    expect(snippet).toContain('height="700"');
    expect(snippet).toContain('height:700px;');
    expect(snippet).not.toContain('data-dett-embed');
    expect(snippet).not.toContain('embed.js');
    expect(read('components/embed/EmbedBuilder.tsx')).toContain(
      "height: appearance.height === 'auto' ? 700 : appearance.height"
    );
  });
});
