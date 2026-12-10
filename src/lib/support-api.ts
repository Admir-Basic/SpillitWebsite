import { env } from '@/lib/env';
import type { Locale } from '@/i18n/routing';

/** Mirrors `PublicSupportRequest` in spillit-backend (`src/public/public.schemas.ts`). */
export const SUPPORT_CATEGORIES = ['CONTACT', 'BUG', 'FEEDBACK', 'PAYMENT', 'DELETE_ACCOUNT'] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const SUPPORT_LIMITS = { email: 200, subject: 120, text: 4000, userId: 64, honeypot: 200 } as const;

export type SupportRequest = {
  category: SupportCategory;
  email: string;
  subject?: string;
  text: string;
  userId?: string;
  locale?: Locale;
  /** Honeypot: humans leave it empty; the API fakes success when it's filled. */
  website?: string;
};

export type SupportError = 'validation' | 'rateLimited' | 'network' | 'generic';
export type SupportResult = { ok: true } | { ok: false; error: SupportError };

/** `POST /v1/public/support` from the browser (CORS allows the website origin). */
export async function sendSupportRequest(body: SupportRequest): Promise<SupportResult> {
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}/v1/public/support`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: 'network' };
  }
  if (res.ok) return { ok: true };

  // Error body: { statusCode, code, message }
  const code = await res
    .json()
    .then((data: unknown) => (data && typeof data === 'object' && 'code' in data ? String(data.code) : null))
    .catch(() => null);
  if (res.status === 429 || code === 'RATE_LIMITED') return { ok: false, error: 'rateLimited' };
  if (res.status === 400) return { ok: false, error: 'validation' };
  return { ok: false, error: 'generic' };
}
