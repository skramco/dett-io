import localFont from 'next/font/local';

/**
 * Inter, self-hosted (latin subset, variable weight 400–800, OFL).
 * next/font/google crashed on Netlify builds while parsing the Google Fonts
 * response, so the LO pages load Inter from this file instead.
 */
export const inter = localFont({
  src: './inter-latin-wght.woff2',
  weight: '400 800',
  style: 'normal',
  display: 'swap',
});
