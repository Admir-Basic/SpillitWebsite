// Public runtime config. NEXT_PUBLIC_* values are inlined at build time.
const trimSlash = (value: string) => value.replace(/\/+$/, '');

export const env = {
  apiUrl: trimSlash(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'),
  /** Canonical public origin: metadataBase, sitemap, robots, invite links. */
  siteUrl: trimSlash(process.env.NEXT_PUBLIC_SITE_URL || 'https://spillit.app'),
  appStoreUrl: process.env.NEXT_PUBLIC_APP_STORE_URL ?? '',
  playStoreUrl: process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? '',
} as const;
