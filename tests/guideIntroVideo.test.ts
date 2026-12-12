import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { guides } from '../lib/guides/guideData';
import { RECAST_GUIDE_SLUG } from '../lib/guides/recastLumpSumGuideExample';
import {
  buildVideoObjectJsonLd,
  formatGuideVideoLength,
  iso8601Duration,
  muxPlaybackUrls,
} from '../lib/guides/guideVideo';

const root = path.resolve(__dirname, '..');
const PLAYBACK_ID = 'TOVTLtyaFAJLNOyfP7X9YUTlPVNOVOBQcCeV5DODwZA';

function readRepo(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

describe('guide intro video', () => {
  it('formats durations as ISO-8601', () => {
    expect(iso8601Duration(29)).toBe('PT29S');
    expect(iso8601Duration(0)).toBe('PT0S');
    expect(iso8601Duration(59)).toBe('PT59S');
    expect(iso8601Duration(60)).toBe('PT1M');
    expect(iso8601Duration(90)).toBe('PT1M30S');
    expect(iso8601Duration(90.4)).toBe('PT1M30S');
    expect(iso8601Duration(3600)).toBe('PT1H');
    expect(iso8601Duration(3601)).toBe('PT1H1S');
    expect(iso8601Duration(3661)).toBe('PT1H1M1S');
    expect(() => iso8601Duration(-1)).toThrow(RangeError);
    expect(() => iso8601Duration(Number.NaN)).toThrow(RangeError);
  });

  it('builds VideoObject JSON-LD from guide video metadata', () => {
    const video = {
      muxPlaybackId: 'playback123',
      title: 'Recast, Refinance, or Prepay a Lump Sum on Your Mortgage',
      description:
        'A 30-second overview comparing a mortgage recast, refinance, principal prepayment, and keeping cash in reserves for a lump sum.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    };

    expect(muxPlaybackUrls(video.muxPlaybackId)).toEqual({
      player: 'https://player.mux.com/playback123',
      thumbnail: 'https://image.mux.com/playback123/thumbnail.jpg',
      stream: 'https://stream.mux.com/playback123.m3u8',
    });

    expect(buildVideoObjectJsonLd(video)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: video.title,
      description: video.description,
      thumbnailUrl: 'https://image.mux.com/playback123/thumbnail.jpg',
      uploadDate: '2026-12-11',
      duration: 'PT29S',
      embedUrl: 'https://player.mux.com/playback123',
      contentUrl: 'https://stream.mux.com/playback123.m3u8',
    });
  });

  it('attaches the recast intro video and leaves every other guide without one', () => {
    const guide = guides.find((item) => item.slug === RECAST_GUIDE_SLUG);
    expect(guide?.video).toEqual({
      muxPlaybackId: PLAYBACK_ID,
      title: 'Recast, Refinance, or Prepay a Lump Sum on Your Mortgage',
      description:
        'A 30-second overview comparing a mortgage recast, refinance, principal prepayment, and keeping cash in reserves for a lump sum.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    });
    expect(guide?.video?.muxPlaybackId).toBe(PLAYBACK_ID);

    const jsonLd = buildVideoObjectJsonLd(guide!.video!);
    expect(jsonLd.duration).toBe('PT29S');
    expect(jsonLd.thumbnailUrl).toBe(`https://image.mux.com/${PLAYBACK_ID}/thumbnail.jpg`);
    expect(jsonLd.embedUrl).toBe(`https://player.mux.com/${PLAYBACK_ID}`);
    expect(jsonLd.contentUrl).toBe(`https://stream.mux.com/${PLAYBACK_ID}.m3u8`);
    expect(jsonLd.uploadDate).toBe('2026-12-11');

    const others = guides.filter((item) => item.slug !== RECAST_GUIDE_SLUG);
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((item) => item.video === undefined)).toBe(true);
  });

  it('embeds the player from GuideLayout and keeps the new copy free of dashes and outside links', () => {
    expect(formatGuideVideoLength(29)).toBe('29 sec');
    expect(formatGuideVideoLength(90)).toBe('1 min 30 sec');
    expect(formatGuideVideoLength(60)).toBe('1 min');

    const player = readRepo('components/mui/guides/GuideIntroVideo.tsx');
    const layout = readRepo('components/mui/GuideLayout.tsx');
    const jsonLd = readRepo('components/JsonLd.tsx');
    const helper = readRepo('lib/guides/guideVideo.ts');
    const copy = [player, layout, helper].join('\n');

    expect(player).toContain('aspectRatio: \'16 / 9\'');
    expect(player).toContain('allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"');
    expect(player).toContain('allowFullScreen');
    expect(player).toContain('loading="lazy"');
    expect(player).toContain('title={video.title}');
    expect(player).toContain('muxPlaybackUrls(video.muxPlaybackId).player');
    expect(layout).toContain('guide.video && <GuideIntroVideo video={guide.video} />');
    expect(layout).toContain('guide.video && <VideoObjectJsonLd video={guide.video} />');
    expect(jsonLd).toContain("buildVideoObjectJsonLd(video)");
    expect(helper).toContain('https://player.mux.com/${muxPlaybackId}');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/homeloanagents/i);
  });
});
