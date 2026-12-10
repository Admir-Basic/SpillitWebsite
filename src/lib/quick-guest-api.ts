import { env } from '@/lib/env';
import type { Locale } from '@/i18n/routing';

/**
 * Guests in a quick game (PLAN.md §3.12): API client for `/q/[code]`, used from the browser only.
 * Types mirror spillit-backend's `contracts/openapi.json` (only the fields this page reads).
 */

export type MemberLite = { userId: string; nickname: string; avatarUrl: string | null };

export type QuestionOption = {
  key: string;
  /** member = one person, option = text/emoji answer (TEAMS: a team), team = TEAM_2V2 pair. */
  kind: 'member' | 'option' | 'team';
  label: string;
  emoji: string | null;
  userId: string | null;
  avatarUrl: string | null;
  members: MemberLite[];
};

export type QuestionResults = {
  totalVotes: number;
  /** Anonymous question with fewer than `minVotesToShow` votes: the aggregate is withheld. */
  hidden: boolean;
  minVotesToShow: number;
  /** Sorted by votes, most first. `voters` is always empty for anonymous questions. */
  options: { key: string; votes: number; percent: number; voters: MemberLite[] }[];
  winnerKeys: string[];
  /** TEAMS: where the majority put each member. */
  teamSplit: (MemberLite & { teamKey: string; percent: number })[];
};

export type QuestionType =
  | 'PICK_ONE'
  | 'PICK_MANY'
  | 'YES_NO'
  | 'OPTIONS'
  | 'WOULD_YOU_RATHER'
  | 'DUEL_1V1'
  | 'TEAM_2V2'
  | 'PREDICT'
  | 'TEAMS'
  | 'ROLE'
  | 'CUSTOM';

export type Question = {
  id: string;
  status: 'WAITING' | 'OPEN' | 'CLOSED';
  /** A string and not `QuestionType`: a newer backend may send a type this page does not know yet. */
  type: string;
  text: string | null;
  isAnonymous: boolean;
  multiSelect: boolean;
  options: QuestionOption[];
  answersCount: number;
  eligibleCount: number;
  /** My selected option keys, null if I haven't voted. */
  myAnswer: string[] | null;
  /** Only when I voted or the question is CLOSED. */
  results: QuestionResults | null;
  /** TEAMS: members to split between the two teams (answer = "<userId>=<teamKey>" for each). */
  assignees: MemberLite[];
  /** Hot seat: the member the question is about and, once CLOSED, the option key(s) they chose. */
  hotSeat?: { member: MemberLite; answer: string[] | null } | null;
};

export type QuickSummaryQuestion = {
  questionId: string;
  index: number;
  text: string;
  isAnonymous: boolean;
  totalVotes: number;
  winnerLabels: string[];
};

export type QuickSummary = {
  questions: QuickSummaryQuestion[];
  mostPicked: { member: MemberLite; count: number } | null;
  mostInSync: { member: MemberLite; matches: number } | null;
  /** HOT_SEAT only, best first. */
  knowsBest?: { member: MemberLite; matches: number; total: number }[];
};

export type QuickGameStatus = 'LOBBY' | 'PLAYING' | 'FINISHED' | 'CANCELLED';

export type QuickGuestState = {
  id: string;
  status: QuickGameStatus;
  mode: 'CLASSIC' | 'HOT_SEAT';
  pack: { name: string; emoji: string | null };
  host: MemberLite;
  /** Active players (members + guests), in join order. Empty once I was removed. */
  players: MemberLite[];
  guestIds: string[];
  target: MemberLite | null;
  questionCount: number;
  /** 0-based; -1 in the lobby. */
  currentIndex: number;
  current: Question | null;
  answeredCount: number;
  playersCount: number;
  summary: QuickSummary | null;
  me: { userId: string; nickname: string };
  removed: boolean;
  /** The group's invite link, only once the game is FINISHED. */
  inviteUrl: string | null;
};

export type QuickPreview = {
  gameId: string;
  status: QuickGameStatus;
  packName: string;
  hostNickname: string;
  playersCount: number;
  joinable: boolean;
  reason?: 'ENDED' | 'GUESTS_OFF' | 'FULL';
};

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;

/** Join codes are 8 characters from a reduced alphabet; the API accepts 4–16 and upper-cases them. */
export const isValidJoinCode = (code: string) => /^[A-Za-z0-9]{4,16}$/.test(code);
export const normalizeJoinCode = (code: string) => code.trim().toUpperCase();

/** `status` 0 = the request never reached the API (offline, DNS, CORS). `code` = the API's machine-readable error code. */
export class QuickApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
  ) {
    super(code ?? `HTTP ${status}`);
    this.name = 'QuickApiError';
  }
}

export const errorCode = (error: unknown): string =>
  error instanceof QuickApiError ? (error.code ?? (error.status === 0 ? 'NETWORK' : `HTTP_${error.status}`)) : 'UNKNOWN';

// ───────────── Storage (this feature only; nothing is ever put in a URL) ─────────────

const INSTALL_KEY = 'spillit-guest-install';
const AUTH_KEY = 'spillit-guest-auth';
const NICKNAME_KEY = 'spillit-guest-nickname';
const gameKey = (code: string) => `spillit-guest-game:${normalizeJoinCode(code)}`;

/** localStorage can be blocked (private mode, embedded browsers): fall back to memory so one visit still works. */
const memory = new Map<string, string>();

function readItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function writeItem(key: string, value: string | null) {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Memory fallback above.
  }
}

function readJson<T>(key: string): T | null {
  const raw = readItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** `crypto.randomUUID` only exists in secure contexts; a phone testing over `http://<LAN IP>` is not one. */
function randomId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** The per-browser secret behind the guest's anonymous account: the same browser gets the same account back. */
function installId(): string {
  const stored = readItem(INSTALL_KEY);
  if (stored && stored.length >= 16) return stored;
  const created = randomId();
  writeItem(INSTALL_KEY, created);
  return created;
}

export type JoinedGame = { gameId: string; nickname: string };

/** The game this browser already joined through this code (returning visitor → straight into the game). */
export function readJoinedGame(code: string): JoinedGame | null {
  const stored = readJson<Partial<JoinedGame>>(gameKey(code));
  return stored && typeof stored.gameId === 'string' && typeof stored.nickname === 'string'
    ? { gameId: stored.gameId, nickname: stored.nickname }
    : null;
}

export function rememberJoinedGame(code: string, joined: JoinedGame) {
  writeItem(gameKey(code), JSON.stringify(joined));
  writeItem(NICKNAME_KEY, joined.nickname);
}

export function forgetJoinedGame(code: string) {
  writeItem(gameKey(code), null);
}

/** Nickname used last time, to prefill the form. */
export const readLastNickname = () => readItem(NICKNAME_KEY) ?? '';

// ───────────── HTTP ─────────────

async function request<T>(path: string, init: { method?: string; body?: unknown; token?: string; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}/v1${path}`, {
      method: init.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
      signal: init.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new QuickApiError(0, null);
  }
  if (res.ok) {
    try {
      return (await res.json()) as T;
    } catch {
      // Not our API answering (a proxy page, another service on the port): treat it like a failed request.
      throw new QuickApiError(0, null);
    }
  }

  // Error body: { statusCode, code, message }
  const code = await res
    .json()
    .then((data: unknown) => (data && typeof data === 'object' && 'code' in data && typeof data.code === 'string' ? data.code : null))
    .catch(() => null);
  throw new QuickApiError(res.status, code ?? (res.status === 429 ? 'RATE_LIMITED' : null));
}

// ───────────── Guest identity: an anonymous account (POST /v1/auth/anonymous, platform WEB) ─────────────

type Tokens = { accessToken: string; accessTokenExpiresAt: string; refreshToken: string; refreshTokenExpiresAt: string };

const EXPIRY_SKEW_MS = 30_000;
const stillValid = (iso: string) => Date.parse(iso) - EXPIRY_SKEW_MS > Date.now();

function readTokens(): Tokens | null {
  const t = readJson<Partial<Tokens>>(AUTH_KEY);
  return t &&
    typeof t.accessToken === 'string' &&
    typeof t.refreshToken === 'string' &&
    typeof t.accessTokenExpiresAt === 'string' &&
    typeof t.refreshTokenExpiresAt === 'string'
    ? (t as Tokens)
    : null;
}

function saveTokens(session: Tokens): string {
  // Only the tokens are kept; the `user` object of the session response is dropped.
  const { accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt } = session;
  writeItem(AUTH_KEY, JSON.stringify({ accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt }));
  return accessToken;
}

/**
 * Refresh tokens rotate, and the API revokes every token of the account when a rotated one is used again. So a
 * refresh must never run twice with the same token: one at a time in this tab (`pending` below) and, where the
 * browser has Web Locks (secure contexts), one at a time across tabs.
 */
function withAuthLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? (locks.request('spillit-guest-auth', task) as Promise<T>) : task();
}

async function renewSession(locale: Locale, rejectedToken: string | null): Promise<string> {
  // Another tab (or an earlier call) may have renewed the session while this one waited.
  const stored = readTokens();
  if (stored && stored.accessToken !== rejectedToken && stillValid(stored.accessTokenExpiresAt)) return stored.accessToken;

  if (stored && stillValid(stored.refreshTokenExpiresAt)) {
    try {
      return saveTokens(await request<Tokens>('/auth/refresh', { method: 'POST', body: { refreshToken: stored.refreshToken } }));
    } catch (error) {
      // Only "this refresh token is no good" falls through to a new sign-in; offline / 5xx / 429 are reported as such.
      if (!(error instanceof QuickApiError) || error.status !== 401) throw error;
    }
  }
  // Same installId → the API hands back the same anonymous account (and the player rows that belong to it).
  return saveTokens(
    await request<Tokens>('/auth/anonymous', { method: 'POST', body: { installId: installId(), platform: 'WEB', locale } }),
  );
}

let pending: Promise<string> | null = null;

function accessToken(locale: Locale, rejectedToken: string | null = null): Promise<string> {
  if (!rejectedToken) {
    const stored = readTokens();
    if (stored && stillValid(stored.accessTokenExpiresAt)) return Promise.resolve(stored.accessToken);
  }
  pending ??= withAuthLock(() => renewSession(locale, rejectedToken)).finally(() => {
    pending = null;
  });
  return pending;
}

async function authed<T>(locale: Locale, path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const token = await accessToken(locale);
  try {
    return await request<T>(path, { ...init, token });
  } catch (error) {
    if (!(error instanceof QuickApiError) || error.status !== 401) throw error;
    // The access token was rejected (expired early, revoked): renew once and retry.
    return request<T>(path, { ...init, token: await accessToken(locale, token) });
  }
}

// ───────────── Endpoints ─────────────

/** `GET /v1/public/quick/:code` — no account needed. Resolves to null when the link is not valid (404 / malformed). */
export async function getQuickPreview(code: string, signal?: AbortSignal): Promise<QuickPreview | null> {
  if (!isValidJoinCode(code)) return null;
  try {
    return await request<QuickPreview>(`/public/quick/${encodeURIComponent(normalizeJoinCode(code))}`, { signal });
  } catch (error) {
    if (error instanceof QuickApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

/** Creates the guest's anonymous account when needed, then joins (idempotent for the same browser). */
export const joinQuickGame = (locale: Locale, code: string, nickname: string) =>
  authed<QuickGuestState>(locale, `/quick-guest/${encodeURIComponent(normalizeJoinCode(code))}/join`, {
    method: 'POST',
    body: { nickname },
  });

export const getQuickGame = (locale: Locale, gameId: string, signal?: AbortSignal) =>
  authed<QuickGuestState>(locale, `/quick-guest/games/${encodeURIComponent(gameId)}`, { signal });

export const answerQuickQuestion = (locale: Locale, gameId: string, questionId: string, choice: string[]) =>
  authed<QuickGuestState>(
    locale,
    `/quick-guest/games/${encodeURIComponent(gameId)}/questions/${encodeURIComponent(questionId)}/answer`,
    { method: 'POST', body: { choice } },
  );

/** Only http(s) links from the API are ever rendered as an `href`. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}
