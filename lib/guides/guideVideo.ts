import type { Guide } from '@/lib/guides/guideData';

export type GuideVideo = NonNullable<Guide['video']>;

/** Compact ISO-8601 duration. 29 seconds is PT29S. Zero components are omitted, except PT0S. */
export function iso8601Duration(durationSeconds: number): string {
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
    throw new RangeError('durationSeconds must be a non-negative finite number');
  }

  const total = Math.round(durationSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  let duration = 'PT';
  if (hours > 0) duration += `${hours}H`;
  if (minutes > 0) duration += `${minutes}M`;
  if (seconds > 0 || duration === 'PT') duration += `${seconds}S`;
  return duration;
}

/** Short label for the player caption. Words only, so it stays distinct from the ISO duration. */
export function formatGuideVideoLength(durationSeconds: number): string {
  const total = Math.max(0, Math.round(Number.isFinite(durationSeconds) ? durationSeconds : 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes === 0) return `${seconds} sec`;
  if (seconds === 0) return `${minutes} min`;
  return `${minutes} min ${seconds} sec`;
}

export function muxPlaybackUrls(muxPlaybackId: string): {
  player: string;
  thumbnail: string;
  stream: string;
} {
  return {
    player: `https://player.mux.com/${muxPlaybackId}`,
    thumbnail: `https://image.mux.com/${muxPlaybackId}/thumbnail.jpg`,
    stream: `https://stream.mux.com/${muxPlaybackId}.m3u8`,
  };
}

/** Schema.org VideoObject for a guide intro. Field set matches the guide video metadata. */
export function buildVideoObjectJsonLd(video: GuideVideo): Record<string, unknown> {
  const urls = muxPlaybackUrls(video.muxPlaybackId);
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description,
    thumbnailUrl: urls.thumbnail,
    uploadDate: video.uploadDate,
    duration: iso8601Duration(video.durationSeconds),
    embedUrl: urls.player,
    contentUrl: urls.stream,
  };
}
