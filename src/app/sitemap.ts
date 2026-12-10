import type { MetadataRoute } from 'next';

import { routing } from '@/i18n/routing';
import { env } from '@/lib/env';
import { languageAlternates, localizedPath, publicPaths } from '@/lib/seo';

const absolute = (path: string) => `${env.siteUrl}${path}`;

/** Every public page in both locales with hreflang alternates. Invite pages (/j/*) and guest game pages (/q/*) are private and excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: absolute(localizedPath(locale, path)),
      changeFrequency: path === '' ? ('weekly' as const) : ('monthly' as const),
      priority: path === '' ? 1 : 0.5,
      alternates: {
        languages: Object.fromEntries(Object.entries(languageAlternates(path)).map(([lang, href]) => [lang, absolute(href)])),
      },
    })),
  );
}
