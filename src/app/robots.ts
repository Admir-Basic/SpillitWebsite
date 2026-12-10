import type { MetadataRoute } from 'next';

import { routing } from '@/i18n/routing';
import { env } from '@/lib/env';

/** Invite links (/j/<code>), guest game links (/q/<code>) and TV screens (/tv/<code>), with or without a locale prefix, are private: not crawled. */
const privatePrefixes = ['/j/', '/q/', '/tv/'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...privatePrefixes, ...routing.locales.flatMap((locale) => privatePrefixes.map((prefix) => `/${locale}${prefix}`))] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
    host: env.siteUrl,
  };
}
