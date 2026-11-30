import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Review hook for one address. Keep crawlers off it so they do not spend the RentCast budget.
        disallow: '/property-facts',
      },
      // Explicitly allow AI crawlers
      {
        userAgent: 'GPTBot',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'Google-Extended',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'ClaudeBot',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'PerplexityBot',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'Amazonbot',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'anthropic-ai',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'Bytespider',
        allow: '/',
        disallow: '/property-facts',
      },
      {
        userAgent: 'CCBot',
        allow: '/',
        disallow: '/property-facts',
      },
    ],
    sitemap: 'https://dett.io/sitemap.xml',
  };
}
