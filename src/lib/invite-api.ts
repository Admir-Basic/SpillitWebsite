import { env } from '@/lib/env';

/** Mirrors `PublicInvitePreview` in spillit-backend: never personal data, only the group's name and size. */
export type InvitePreview = { name: string; memberCount: number; maxMembers: number };

export type InviteLookup =
  | { status: 'ok'; invite: InvitePreview }
  | { status: 'notFound' }
  | { status: 'error' };

/** Same bounds as the API's `:code` param (4–32); invite links use base62 codes. */
export const isValidInviteCode = (code: string) => /^[A-Za-z0-9_-]{4,32}$/.test(code);

/** Referral code of the member who shared the link (`?r=`), passed on to the app unchanged. */
export const isValidReferralCode = (code: string) => /^[A-Za-z0-9]{1,32}$/.test(code);

/**
 * `GET /v1/public/invites/:code`, server-side and uncached (request-specific; render inside <Suspense>).
 * Note: the API rate-limits this per IP, and here the IP is the web server's (60 req/min).
 */
export async function lookupInvite(code: string): Promise<InviteLookup> {
  if (!isValidInviteCode(code)) return { status: 'notFound' };
  try {
    const res = await fetch(`${env.apiUrl}/v1/public/invites/${encodeURIComponent(code)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404 || res.status === 400) return { status: 'notFound' };
    if (!res.ok) return { status: 'error' };
    const data = (await res.json()) as Partial<InvitePreview>;
    if (typeof data.name !== 'string' || typeof data.memberCount !== 'number' || typeof data.maxMembers !== 'number') {
      return { status: 'error' };
    }
    return { status: 'ok', invite: { name: data.name, memberCount: data.memberCount, maxMembers: data.maxMembers } };
  } catch {
    return { status: 'error' };
  }
}
