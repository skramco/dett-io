'use client';

import { Box, Paper, Typography } from '@mui/material';
import {
  formatGuideVideoLength,
  muxPlaybackUrls,
  type GuideVideo,
} from '@/lib/guides/guideVideo';

interface GuideIntroVideoProps {
  video: GuideVideo;
}

/**
 * 16:9 Mux player for a guide's talking-head intro.
 * Rendered by GuideLayout when the guide has video metadata.
 */
export function GuideIntroVideo({ video }: GuideIntroVideoProps) {
  const playerUrl = muxPlaybackUrls(video.muxPlaybackId).player;

  return (
    <Paper
      component="figure"
      elevation={0}
      sx={{
        m: 0,
        mb: 4,
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          bgcolor: 'grey.900',
        }}
      >
        <Box
          component="iframe"
          src={playerUrl}
          title={video.title}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          loading="lazy"
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            border: 0,
          }}
        />
      </Box>
      <Box component="figcaption" sx={{ px: { xs: 2, md: 2.5 }, py: 2 }}>
        <Typography variant="subtitle1" component="p" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {video.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {video.description}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          {formatGuideVideoLength(video.durationSeconds)}
        </Typography>
      </Box>
    </Paper>
  );
}
