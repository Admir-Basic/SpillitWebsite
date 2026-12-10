import createMiddleware from 'next-intl/middleware';

import { routing } from './i18n/routing';

// Next.js 16 renamed `middleware.ts` to `proxy.ts`. Adds the locale prefix (/en, /bs) to every page route.
export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next internals and any path with a dot (static files, /.well-known/*, /app-ads.txt).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
